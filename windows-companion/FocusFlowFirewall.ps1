param(
    [switch]$Listen,
    [string]$RestoreSession,
    [string]$ClientSid
)

$ErrorActionPreference = 'Stop'
$PipeName = 'FocusFlowFirewallCompanion'
$RuleGroupPrefix = 'FocusFlow-Temporary-'
$StateDirectory = Join-Path $env:LOCALAPPDATA 'FocusFlow\FirewallSessions'
$ScriptPath = $PSCommandPath

function Test-IsAdministrator {
    $identity = [Security.Principal.WindowsIdentity]::GetCurrent()
    $principal = [Security.Principal.WindowsPrincipal]::new($identity)
    return $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
}

function Restore-FocusFlowSession([string]$SessionId) {
    if ($SessionId -notmatch '^[a-f0-9-]{36}$') {
        throw 'Invalid session identifier.'
    }

    $group = "$RuleGroupPrefix$SessionId"
    $rules = @(Get-NetFirewallRule -Group $group -ErrorAction SilentlyContinue)
    foreach ($rule in $rules) {
        Remove-NetFirewallRule -Name $rule.Name -ErrorAction Stop
    }

    $taskName = "FocusFlowRestore-$SessionId"
    Unregister-ScheduledTask -TaskName $taskName -Confirm:$false -ErrorAction SilentlyContinue
    $statePath = Join-Path $StateDirectory "$SessionId.json"
    if (Test-Path -LiteralPath $statePath) {
        Remove-Item -LiteralPath $statePath -Force
    }
    return [pscustomobject]@{
        active = $false
        restoredRules = $rules.Count
        sessionId = $SessionId
    }
}

function Get-CompanionStatus {
    $sessions = @()
    if (Test-Path -LiteralPath $StateDirectory) {
        foreach ($stateFile in Get-ChildItem -LiteralPath $StateDirectory -Filter '*.json' -File) {
            try {
                $state = Get-Content -LiteralPath $stateFile.FullName -Raw | ConvertFrom-Json
                if ([DateTimeOffset]::Parse($state.expiresAt).UtcDateTime -le [DateTime]::UtcNow) {
                    [void](Restore-FocusFlowSession $state.sessionId)
                } else {
                    $group = "$RuleGroupPrefix$($state.sessionId)"
                    $rules = @(Get-NetFirewallRule -Group $group -ErrorAction SilentlyContinue)
                    $sessions += [pscustomobject]@{
                        sessionId = $state.sessionId
                        expiresAt = $state.expiresAt
                        activeRuleCount = $rules.Count
                        applications = @($state.applications)
                    }
                }
            } catch {
                Write-Warning "Could not reconcile state file $($stateFile.FullName): $($_.Exception.Message)"
            }
        }
    }

    return [pscustomobject]@{
        available = $true
        elevated = (Test-IsAdministrator)
        activeSessions = $sessions
        notificationSuppression = 'unsupported'
        limitation = 'Windows Firewall rules restrict network traffic for selected executable files only. They do not prevent launch or silence app notifications.'
    }
}

function Get-InstalledDesktopApps {
    $shell = New-Object -ComObject WScript.Shell
    $roots = @(
        (Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs'),
        (Join-Path $env:ProgramData 'Microsoft\Windows\Start Menu\Programs')
    ) | Where-Object { Test-Path -LiteralPath $_ }
    $appsByPath = @{}

    foreach ($root in $roots) {
        foreach ($shortcut in Get-ChildItem -LiteralPath $root -Filter '*.lnk' -Recurse -File -ErrorAction SilentlyContinue) {
            try {
                $target = [Environment]::ExpandEnvironmentVariables(
                    $shell.CreateShortcut($shortcut.FullName).TargetPath
                )
                if (-not $target -or [IO.Path]::GetExtension($target) -ine '.exe') {
                    continue
                }
                $target = [IO.Path]::GetFullPath($target)
                if (-not (Test-Path -LiteralPath $target -PathType Leaf)) {
                    continue
                }
                $windowsDirectory = [IO.Path]::GetFullPath($env:SystemRoot).TrimEnd('\') + '\'
                if ($target.StartsWith($windowsDirectory, [StringComparison]::OrdinalIgnoreCase)) {
                    continue
                }
                $key = $target.ToLowerInvariant()
                if (-not $appsByPath.ContainsKey($key)) {
                    $appsByPath[$key] = [pscustomobject]@{
                        id = $key
                        name = [IO.Path]::GetFileNameWithoutExtension($shortcut.Name)
                        path = $target
                        supported = $true
                    }
                }
            } catch {
                Write-Verbose "Skipped unreadable shortcut $($shortcut.FullName): $($_.Exception.Message)"
            }
        }
    }

    return @($appsByPath.Values | Sort-Object name)
}

function Start-FocusFlowSession($Request) {
    if (-not (Test-IsAdministrator)) {
        throw 'The Windows companion is not elevated. Approve the Windows permission prompt to manage Firewall rules.'
    }
    $sessionId = [string]$Request.sessionId
    if ($sessionId -notmatch '^[a-f0-9-]{36}$') {
        throw 'Invalid session identifier.'
    }
    $expiresAt = [DateTimeOffset]::Parse([string]$Request.expiresAt)
    $secondsRemaining = ($expiresAt.UtcDateTime - [DateTime]::UtcNow).TotalSeconds
    if ($secondsRemaining -lt 5 -or $secondsRemaining -gt 10860) {
        throw 'The requested restriction lease must be between 5 seconds and 3 hours.'
    }

    $applications = @($Request.applications)
    if ($applications.Count -lt 1 -or $applications.Count -gt 20) {
        throw 'Select between 1 and 20 supported desktop applications.'
    }
    $validated = @()
    $seenPaths = @{}
    foreach ($application in $applications) {
        $name = ([string]$application.name).Trim()
        $program = [IO.Path]::GetFullPath([string]$application.path)
        if ($name.Length -lt 1 -or $name.Length -gt 100 -or
            [IO.Path]::GetExtension($program) -ine '.exe' -or
            -not (Test-Path -LiteralPath $program -PathType Leaf)) {
            throw "Unsupported executable target: $name"
        }
        $windowsDirectory = [IO.Path]::GetFullPath($env:SystemRoot).TrimEnd('\') + '\'
        if ($program.StartsWith($windowsDirectory, [StringComparison]::OrdinalIgnoreCase)) {
            throw 'Windows system executables cannot be selected.'
        }
        $key = $program.ToLowerInvariant()
        if (-not $seenPaths.ContainsKey($key)) {
            $seenPaths[$key] = $true
            $validated += [pscustomobject]@{
                id = $key
                name = $name
                path = $program
                supported = $true
            }
        }
    }
    if ($validated.Count -ne $applications.Count) {
        throw 'Duplicate executable paths are not allowed in a restriction request.'
    }

    [void](Restore-FocusFlowSession $sessionId)
    New-Item -ItemType Directory -Path $StateDirectory -Force | Out-Null
    $taskName = "FocusFlowRestore-$sessionId"
    $group = "$RuleGroupPrefix$sessionId"
    $statePath = Join-Path $StateDirectory "$sessionId.json"
    $state = [pscustomobject]@{
        sessionId = $sessionId
        expiresAt = $expiresAt.ToUniversalTime().ToString('o')
        applications = @($validated)
    }

    $powerShellPath = Join-Path $PSHOME 'powershell.exe'
    $taskArguments = "-NoProfile -File `"$ScriptPath`" -RestoreSession $sessionId"
    $action = New-ScheduledTaskAction -Execute $powerShellPath -Argument $taskArguments
    $trigger = New-ScheduledTaskTrigger -Once -At ([DateTime]::Now.AddSeconds($secondsRemaining + 15))
    $principal = New-ScheduledTaskPrincipal `
        -UserId ([Security.Principal.WindowsIdentity]::GetCurrent().Name) `
        -LogonType Interactive `
        -RunLevel Highest
    $taskSettings = New-ScheduledTaskSettingsSet -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Minutes 2)

    try {
        Register-ScheduledTask `
            -TaskName $taskName `
            -Action $action `
            -Trigger $trigger `
            -Principal $principal `
            -Settings $taskSettings `
            -Description 'Restores Focus Flow temporary per-application Firewall rules.' `
            -Force | Out-Null
        $state | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $statePath -Encoding UTF8

        $createdRules = @()
        try {
            foreach ($application in $validated) {
                $suffix = [Guid]::NewGuid().ToString('N')
                foreach ($direction in @('Outbound', 'Inbound')) {
                    $ruleName = "FocusFlow-$sessionId-$suffix-$direction"
                    New-NetFirewallRule `
                        -Name $ruleName `
                        -DisplayName "Focus Flow temporary $direction restriction" `
                        -Group $group `
                        -Program $application.path `
                        -Direction $direction `
                        -Action Block `
                        -Profile Any `
                        -Enabled True `
                        -ErrorAction Stop | Out-Null
                    $createdRules += $ruleName
                }
            }
        } catch {
            foreach ($ruleName in $createdRules) {
                Remove-NetFirewallRule -Name $ruleName -ErrorAction SilentlyContinue
            }
            throw
        }
    } catch {
        [void](Restore-FocusFlowSession $sessionId)
        throw "Could not safely activate temporary restrictions: $($_.Exception.Message)"
    }

    $activeRules = @(Get-NetFirewallRule -Group $group -ErrorAction Stop)
    if ($activeRules.Count -ne ($validated.Count * 2)) {
        [void](Restore-FocusFlowSession $sessionId)
        throw 'Windows did not report all expected Firewall rules as active; changes were restored.'
    }

    return [pscustomobject]@{
        active = $true
        sessionId = $sessionId
        expiresAt = $expiresAt.ToUniversalTime().ToString('o')
        applications = @($validated)
        activeRuleCount = $activeRules.Count
        notificationSuppression = 'unsupported'
        limitation = 'Only network traffic for these executable paths is blocked. The applications may still open; notifications are unchanged.'
    }
}

if ($RestoreSession) {
    if (-not (Test-IsAdministrator)) {
        throw 'Administrator permission is required to restore Focus Flow Firewall rules.'
    }
    [void](Restore-FocusFlowSession $RestoreSession)
    exit 0
}

if (-not $Listen) {
    throw 'Run this helper from Focus Flow or specify -Listen.'
}

if (-not (Test-IsAdministrator)) {
    $argumentList = @('-NoProfile', '-File', "`"$ScriptPath`"", '-Listen')
    if ($ClientSid) {
        $argumentList += @('-ClientSid', $ClientSid)
    }
    Start-Process -FilePath (Join-Path $PSHOME 'powershell.exe') -Verb RunAs -ArgumentList $argumentList
    exit 0
}

$companionMutex = [System.Threading.Mutex]::new($false, 'Local\FocusFlowFirewallCompanion')
if (-not $companionMutex.WaitOne(0)) {
    exit 0
}

New-Item -ItemType Directory -Path $StateDirectory -Force | Out-Null
[void](Get-CompanionStatus)

$currentSid = if ($ClientSid -match '^S-\d-\d+(?:-\d+)+$') {
    [Security.Principal.SecurityIdentifier]::new($ClientSid)
} else {
    [Security.Principal.WindowsIdentity]::GetCurrent().User
}
$pipeSecurity = [System.IO.Pipes.PipeSecurity]::new()
$pipeRule = [System.IO.Pipes.PipeAccessRule]::new(
    $currentSid,
    [System.IO.Pipes.PipeAccessRights]::ReadWrite,
    [System.Security.AccessControl.AccessControlType]::Allow
)
$pipeSecurity.AddAccessRule($pipeRule)

while ($true) {
    $pipe = [System.IO.Pipes.NamedPipeServerStream]::new(
        $PipeName,
        [System.IO.Pipes.PipeDirection]::InOut,
        1,
        [System.IO.Pipes.PipeTransmissionMode]::Byte,
        [System.IO.Pipes.PipeOptions]::None,
        4096,
        4096,
        $pipeSecurity
    )
    try {
        $pipe.WaitForConnection()
        $reader = [System.IO.StreamReader]::new($pipe, [Text.Encoding]::UTF8, $false, 1024, $true)
        $writer = [System.IO.StreamWriter]::new($pipe, [Text.Encoding]::UTF8, 1024, $true)
        $writer.AutoFlush = $true
        $request = $reader.ReadLine() | ConvertFrom-Json
        try {
            switch ([string]$request.command) {
                'ping' { $response = Get-CompanionStatus }
                'apps' { $response = [pscustomobject]@{ applications = @(Get-InstalledDesktopApps) } }
                'start' { $response = Start-FocusFlowSession $request }
                'restore' { $response = Restore-FocusFlowSession ([string]$request.sessionId) }
                default { throw 'Unsupported companion command.' }
            }
            $envelope = [pscustomobject]@{ ok = $true; data = $response }
        } catch {
            $envelope = [pscustomobject]@{ ok = $false; error = $_.Exception.Message }
        }
        $writer.WriteLine(($envelope | ConvertTo-Json -Depth 8 -Compress))
        $reader.Dispose()
        $writer.Dispose()
    } catch {
        Write-Warning "Focus Flow companion request failed: $($_.Exception.Message)"
    } finally {
        $pipe.Dispose()
    }
}
