import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  Lock,
  Music,
  Plus,
  RotateCcw,
  Shield,
  Trash2,
  Unlock,
} from 'lucide-react';
import type { AppSettings, BlockedWebsite } from '../types/models';
import { SOUND_TRACKS } from '../services/audioEngine';
import type { SoundTrackId } from '../services/audioEngine';

const SANCTUARY_BANNER = '/src/assets/images/focus_sanctuary_banner_1794491250735.jpg';

const PROFILES: Array<AppSettings['activeBlockerProfile']> = [
  'Study Mode',
  'Exam Mode',
  'Work Mode',
  'Custom Mode',
];

interface DeepFocusBlockerViewProps {
  settings: AppSettings;
  blockedWebsites: BlockedWebsite[];
  deepFocusActive: boolean;
  deepFocusRemainingMs: number;
  deepFocusTotalMs: number;
  activeTrack: SoundTrackId | null;
  audioPlaying: boolean;
  onStartDeepFocus: (minutes: number, soundTrack: SoundTrackId | null) => void;
  onEmergencyUnlockDeepFocus: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onAddBlockedSite: (domain: string, category: string, profiles: string[]) => void;
  onToggleBlockedSite: (site: BlockedWebsite) => void;
  onDeleteBlockedSite: (id: number) => void;
  onRestoreAllWebsites: () => void;
}

export const DeepFocusBlockerView: React.FC<DeepFocusBlockerViewProps> = ({
  settings,
  blockedWebsites,
  deepFocusActive,
  deepFocusRemainingMs,
  deepFocusTotalMs,
  activeTrack,
  audioPlaying,
  onStartDeepFocus,
  onEmergencyUnlockDeepFocus,
  onUpdateSettings,
  onAddBlockedSite,
  onToggleBlockedSite,
  onDeleteBlockedSite,
  onRestoreAllWebsites,
}) => {
  const [selectedMinutes, setSelectedMinutes] = useState<number>(45);
  const [selectedSound, setSelectedSound] = useState<SoundTrackId | 'none'>(
    activeTrack || 'rain'
  );
  const [confirmUnlockModal, setConfirmUnlockModal] = useState<boolean>(false);
  const [confirmRestoreModal, setConfirmRestoreModal] = useState<boolean>(false);
  const [newDomain, setNewDomain] = useState<string>('');
  const [newCategory, setNewCategory] = useState<string>('Social Media');
  const [copiedScript, setCopiedScript] = useState<boolean>(false);
  const [bannerFailed, setBannerFailed] = useState<boolean>(false);

  const profileSites = blockedWebsites.filter(
    (s) => s.enabled && s.profiles.includes(settings.activeBlockerProfile)
  );

  const remainingSecs = Math.ceil(deepFocusRemainingMs / 1000);
  const dfMins = Math.floor(remainingSecs / 60);
  const dfSecs = remainingSecs % 60;
  const dfProgress =
    deepFocusTotalMs > 0
      ? Math.min(100, Math.round(((deepFocusTotalMs - deepFocusRemainingMs) / deepFocusTotalMs) * 100))
      : 0;

  const generateSafeWindowsHostsScript = () => {
    const domains = profileSites.map((s) => s.domain);
    const entries = domains
      .flatMap((d) => [`127.0.0.1 ${d}`, `127.0.0.1 www.${d}`])
      .join('\n');

    return `# Focus Flow Safe Windows 10/11 Hosts-File Manager (${settings.activeBlockerProfile})
# Requires Explicit Administrator Consent (Run PowerShell as Administrator)
$HostsPath = "$env:SystemRoot\\System32\\drivers\\etc\\hosts"
$BackupPath = "$env:SystemRoot\\System32\\drivers\\etc\\hosts.focusflow.bak"

# 1. Create verified backup if not already backed up
if (-not (Test-Path $BackupPath)) {
    Copy-Item -Path $HostsPath -Destination $BackupPath -Force
    Write-Host "Backup created at $BackupPath"
}

# 2. Preserve all unrelated user/system hosts entries
$RawLines = Get-Content -Path $HostsPath
$Cleaned = @()
$InsideFocusFlow = $false
foreach ($Line in $RawLines) {
    if ($Line -eq "# BEGIN FOCUS_FLOW_MANAGED") { $InsideFocusFlow = $true; continue }
    if ($Line -eq "# END FOCUS_FLOW_MANAGED") { $InsideFocusFlow = $false; continue }
    if (-not $InsideFocusFlow) { $Cleaned += $Line }
}

# 3. Append Focus Flow managed block
$ManagedBlock = @(
    "# BEGIN FOCUS_FLOW_MANAGED",
${domains.length > 0 ? entries.split('\n').map((l) => `    "${l}"`).join(',\n') : '    "# No active domains in current profile"'}
    "# END FOCUS_FLOW_MANAGED"
)

Set-Content -Path $HostsPath -Value ($Cleaned + $ManagedBlock) -Encoding ASCII
ipconfig /flushdns | Out-Null
Write-Host "Focus Flow profile '${settings.activeBlockerProfile}' applied safely."`;
  };

  const handleCopyScript = async () => {
    await navigator.clipboard.writeText(generateSafeWindowsHostsScript());
    setCopiedScript(true);
    window.setTimeout(() => setCopiedScript(false), 2000);
  };

  const handleDownloadScript = () => {
    const blob = new Blob([generateSafeWindowsHostsScript()], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'FocusFlow-HostsBlocker.ps1';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          Deep Focus Mode &amp; Website Blocker
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
          Distraction-locked focus sessions paired with safe, reversible Windows hosts-file profile
          management
        </p>
      </div>

      {/* Deep Focus Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-6">
          {!deepFocusActive ? (
            <>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 text-xs font-semibold">
                  <Lock className="w-4 h-4" />
                  <span>Strict Distraction-Free Sprint</span>
                </div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                  Launch Deep Focus Sanctuary
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Locks workspace navigation, activates your selected website blocker profile, and
                  connects ambient background sound. Exiting early requires emergency confirmation
                  and logs an interrupted session in SQLite.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Strict Focus Duration
                  </label>
                  <select
                    value={selectedMinutes}
                    onChange={(e) => setSelectedMinutes(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
                  >
                    <option value={25}>25 Minutes (Standard Sprint)</option>
                    <option value={45}>45 Minutes (Deep Study Block)</option>
                    <option value={60}>60 Minutes (Thesis / Coding Immersion)</option>
                    <option value={90}>90 Minutes (Exam Simulation)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Connected Focus Audio
                  </label>
                  <select
                    value={selectedSound}
                    onChange={(e) => setSelectedSound(e.target.value as SoundTrackId | 'none')}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100"
                  >
                    <option value="none">Silent Focus (No Audio)</option>
                    {SOUND_TRACKS.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Active Profile: <strong className="text-slate-800 dark:text-slate-200">{settings.activeBlockerProfile}</strong> ·{' '}
                  <span className="tabular-nums">{profileSites.length} domains queued</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onStartDeepFocus(
                      selectedMinutes,
                      selectedSound === 'none' ? null : selectedSound
                    )
                  }
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Lock className="w-4 h-4" />
                  <span>Start Strict Focus Session</span>
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  <Shield className="w-4 h-4" />
                  Deep Focus Lock Active · {settings.activeBlockerProfile}
                </span>
                {audioPlaying && activeTrack && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <Music className="w-3.5 h-3.5" />
                    Playing {SOUND_TRACKS.find((t) => t.id === activeTrack)?.title}
                  </span>
                )}
              </div>

              <div className="text-center py-4 space-y-2">
                <div className="text-5xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
                  {String(dfMins).padStart(2, '0')}:{String(dfSecs).padStart(2, '0')}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {dfProgress}% of strict session completed
                </p>
              </div>

              <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  style={{ width: `${dfProgress}%` }}
                  className="h-full bg-indigo-600 dark:bg-indigo-500 transition-all duration-200"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Navigation lock is enforced inside Focus Flow until countdown finishes.
                </p>
                <button
                  type="button"
                  onClick={() => setConfirmUnlockModal(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Unlock className="w-3.5 h-3.5" />
                  <span>Emergency Unlock</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Sanctuary Visual + Transparent Enforcement Boundary */}
        <div className="lg:col-span-5 rounded-xl overflow-hidden bg-slate-900 border border-slate-200 dark:border-slate-800 relative min-h-[280px] flex flex-col justify-end">
          {!bannerFailed ? (
            <img
              src={SANCTUARY_BANNER}
              alt="Minimalist evening study desk sanctuary"
              referrerPolicy="no-referrer"
              onError={() => setBannerFailed(true)}
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/65 to-slate-950/20" />

          <div className="relative p-6 space-y-3 text-slate-100">
            <h3 className="text-sm font-semibold">
              Enforcement Transparency: Enforced vs. Advisory Controls
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-300 leading-relaxed">
              <li>
                <strong className="text-white">Enforced in App:</strong> Sidebar navigation lock,
                interrupted session logging on early unlock, and automatic ambient sound pairing.
              </li>
              <li>
                <strong className="text-white">Enforced on Windows (with Admin Consent):</strong>{' '}
                Domain-level resolution redirection in{' '}
                <code className="font-mono text-indigo-300">drivers\etc\hosts</code> with automatic{' '}
                <code className="font-mono text-indigo-300">.bak</code> backup.
              </li>
              <li>
                <strong className="text-white">Advisory / Scope Limit:</strong> Hosts-file blocking
                is not a packet firewall; DoH browsers, cached sockets, or mobile apps require
                mindful self-regulation.
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Website Blocker Configuration */}
      <section className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Website Blocker Profiles &amp; Domain Rules
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Select a blocking mode, manage distracting domains, or restore all websites safely
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onUpdateSettings({ blockerActive: !settings.blockerActive })}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                settings.blockerActive
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                  : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90'
              }`}
            >
              {settings.blockerActive ? 'Blocking Status: Active' : 'Activate Profile Blocking'}
            </button>

            <button
              type="button"
              onClick={() => setConfirmRestoreModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restore All Websites</span>
            </button>
          </div>
        </div>

        {/* Profile Selector */}
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 w-fit">
          {PROFILES.map((profile) => {
            const active = settings.activeBlockerProfile === profile;
            return (
              <button
                key={profile}
                type="button"
                onClick={() => onUpdateSettings({ activeBlockerProfile: profile })}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {profile}
              </button>
            );
          })}
        </div>

        {/* Add Custom Domain Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newDomain.trim()) return;
            onAddBlockedSite(newDomain, newCategory, [
              settings.activeBlockerProfile,
              'Custom Mode',
            ]);
            setNewDomain('');
          }}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
        >
          <input
            type="text"
            value={newDomain}
            onChange={(e) => setNewDomain(e.target.value)}
            placeholder="Add domain (e.g. x.com, twitch.tv, netflix.com)"
            className="flex-1 px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100"
          />
          <select
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            className="px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100"
          >
            <option value="Social Media">Social Media</option>
            <option value="Video Streaming">Video Streaming</option>
            <option value="Gaming & Entertainment">Gaming &amp; Entertainment</option>
            <option value="Forums & News">Forums &amp; News</option>
          </select>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Domain</span>
          </button>
        </form>

        {/* Blocked Domains Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pr-4 font-medium">Domain</th>
                <th className="py-2.5 px-4 font-medium">Category · Profiles</th>
                <th className="py-2.5 px-4 font-medium">Rule State</th>
                <th className="py-2.5 pl-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {blockedWebsites.map((site) => {
                const inCurrentProfile = site.profiles.includes(settings.activeBlockerProfile);
                return (
                  <tr key={site.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 pr-4 font-mono text-slate-900 dark:text-slate-100">
                      {site.domain}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500 dark:text-slate-400">
                      {site.category} · {site.profiles.join(' / ')}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      {site.enabled && inCurrentProfile ? (
                        <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                          Blocked in {settings.activeBlockerProfile}
                        </span>
                      ) : site.enabled ? (
                        <span className="text-slate-500 dark:text-slate-400">
                          Enabled (Other profiles)
                        </span>
                      ) : (
                        <span className="text-slate-400 dark:text-slate-500">Disabled</span>
                      )}
                    </td>
                    <td className="py-3 pl-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onToggleBlockedSite(site)}
                        className="px-2.5 py-1 rounded text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:opacity-80 cursor-pointer"
                      >
                        {site.enabled ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteBlockedSite(site.id)}
                        aria-label={`Remove ${site.domain}`}
                        className="p-1.5 rounded text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4 inline" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Safe Windows Hosts Script & Manual Recovery */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Windows 10/11 Safe Hosts-File Script &amp; Manual Crash Recovery
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Backs up <code className="font-mono">hosts.focusflow.bak</code>, modifies only{' '}
                <code className="font-mono">FOCUS_FLOW_MANAGED</code> markers, and preserves system
                entries.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyScript}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
              >
                {copiedScript ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedScript ? 'Copied' : 'Copy PowerShell'}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadScript}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-xs font-medium text-white dark:text-slate-900 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export .ps1</span>
              </button>
            </div>
          </div>

          <pre className="p-4 rounded-lg bg-slate-950 text-slate-200 text-xs font-mono overflow-x-auto leading-relaxed">
            {generateSafeWindowsHostsScript()}
          </pre>

          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            <strong>Manual Recovery Procedure (if system crashes):</strong> Open PowerShell as
            Administrator and run{' '}
            <code className="font-mono text-slate-800 dark:text-slate-200">
              Copy-Item &quot;$env:SystemRoot\System32\drivers\etc\hosts.focusflow.bak&quot;
              &quot;$env:SystemRoot\System32\drivers\etc\hosts&quot; -Force; ipconfig /flushdns
            </code>
            .
          </p>
        </div>
      </section>

      {/* Emergency Unlock Confirmation Modal */}
      {confirmUnlockModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
          <div className="max-w-md w-full p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-semibold text-sm">
              <AlertTriangle className="w-5 h-5" />
              <span>Confirm Emergency Unlock</span>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Ending Deep Focus early will unlock navigation immediately and record this session as{' '}
              <strong>Interrupted</strong> in <code className="font-mono">focusflow.db</code>. Do
              you want to proceed?
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmUnlockModal(false)}
                className="px-4 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-medium cursor-pointer"
              >
                Stay Focused
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmUnlockModal(false);
                  onEmergencyUnlockDeepFocus();
                }}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
              >
                Unlock &amp; Log Interruption
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Restore All Websites Confirmation Modal */}
      {confirmRestoreModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
          <div className="max-w-md w-full p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Restore All Websites?
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              This disables all active blocking rules across every profile and sets Website Blocker
              status to inactive. Your domain list remains saved so you can re-enable rules later.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmRestoreModal(false)}
                className="px-4 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmRestoreModal(false);
                  onRestoreAllWebsites();
                }}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
              >
                Restore All Websites
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
