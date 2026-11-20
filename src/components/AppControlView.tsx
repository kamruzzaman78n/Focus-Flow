import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Link2,
  LoaderCircle,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  X,
} from 'lucide-react';
import type {
  AppSettings,
  WindowsApplicationTarget,
  WindowsCompanionStatus,
} from '../types/models';

interface AppControlViewProps {
  settings: AppSettings;
  companionStatus: WindowsCompanionStatus | null;
  installedApplications: WindowsApplicationTarget[];
  busy: boolean;
  locked: boolean;
  error: string | null;
  onConnectCompanion: () => void;
  onRefresh: () => void;
  onRestoreSession: (sessionId: string) => void;
  onSaveSelection: (applications: WindowsApplicationTarget[]) => void;
}

export function AppControlView({
  settings,
  companionStatus,
  installedApplications,
  busy,
  locked,
  error,
  onConnectCompanion,
  onRefresh,
  onRestoreSession,
  onSaveSelection,
}: AppControlViewProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<WindowsApplicationTarget[]>(
    settings.selectedWindowsApps
  );
  const selectedIds = new Set(selected.map((application) => application.id.toLowerCase()));
  const filteredApplications = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return installedApplications.filter(
      (application) =>
        !normalizedQuery ||
        application.name.toLowerCase().includes(normalizedQuery) ||
        application.path.toLowerCase().includes(normalizedQuery)
    );
  }, [installedApplications, query]);
  const dirty =
    JSON.stringify(selected.map((app) => app.id).sort()) !==
    JSON.stringify(settings.selectedWindowsApps.map((app) => app.id).sort());

  const toggleApplication = (application: WindowsApplicationTarget) => {
    setSelected((current) =>
      current.some((item) => item.id.toLowerCase() === application.id.toLowerCase())
        ? current.filter((item) => item.id.toLowerCase() !== application.id.toLowerCase())
        : [...current, application]
    );
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          Selective App Restrictions
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Choose desktop executables whose network traffic Focus Flow may restrict during an active
          focus session.
        </p>
      </header>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex gap-3">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                companionStatus?.available && companionStatus.elevated
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                  : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
              }`}
            >
              {companionStatus?.available && companionStatus.elevated ? (
                <CheckCircle2 className="h-5 w-5" />
              ) : (
                <ShieldAlert className="h-5 w-5" />
              )}
            </div>
            <div>
              <h2 className="text-sm font-semibold">Optional Windows Firewall companion</h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {companionStatus?.available && companionStatus.elevated
                  ? 'Connected with Administrator permission. Restrictions are applied only after you confirm a focus session.'
                  : 'Not connected. Connecting starts the local PowerShell companion and requests Windows Administrator permission.'}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onRefresh}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
            <button
              type="button"
              onClick={onConnectCompanion}
              disabled={busy || Boolean(companionStatus?.available && companionStatus.elevated)}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
            >
              {busy ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Link2 className="h-3.5 w-3.5" />}
              Connect with Windows permission
            </button>
          </div>
        </div>

        {error && (
          <p role="alert" className="mt-4 rounded-lg bg-rose-50 p-3 text-xs text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
            {error}
          </p>
        )}

        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-200 p-3 text-xs dark:border-slate-800">
            <p className="font-semibold text-slate-800 dark:text-slate-200">Restriction capability</p>
            <p className="mt-1 text-slate-500 dark:text-slate-400">
              Windows Firewall rules block inbound and outbound network traffic for selected executable paths. They do not prevent those apps from opening.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 p-3 text-xs dark:border-slate-800">
            <p className="font-semibold text-slate-800 dark:text-slate-200">Notifications</p>
            <p className="mt-1 text-slate-500 dark:text-slate-400">
              Windows does not provide this companion a universal per-app notification mute. Configure Do Not Disturb in Windows Settings for the closest system-wide option.
            </p>
          </div>
        </div>

        {companionStatus?.activeSessions.map((session) => (
          <div
            key={session.sessionId}
            className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs dark:border-emerald-900 dark:bg-emerald-950/30"
          >
            <span className="font-medium text-emerald-800 dark:text-emerald-200">
              {session.activeRuleCount} Firewall rules currently active for{' '}
              {session.applications.map((application) => application.name).join(', ')}
            </span>
            <span className="text-emerald-700 dark:text-emerald-300">
              Auto-restore scheduled for {new Date(session.expiresAt).toLocaleTimeString()}
            </span>
            <button
              type="button"
              disabled={busy}
              onClick={() => onRestoreSession(session.sessionId)}
              className="rounded-md border border-emerald-300 px-2.5 py-1.5 font-medium text-emerald-800 hover:bg-emerald-100 disabled:opacity-40 dark:border-emerald-800 dark:text-emerald-200 dark:hover:bg-emerald-900/50"
            >
              Restore now
            </button>
          </div>
        ))}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <Shield className="h-4 w-4 text-indigo-500" />
              Selected applications <span className="text-slate-400">({selected.length}/20)</span>
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {locked
                ? 'Selection is locked while a focus timer is running so the active Firewall rules remain predictable.'
                : 'Each account stores its selection separately. No app is restricted until you confirm a focus session.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSaveSelection(selected)}
            disabled={!dirty || busy || locked}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-40"
          >
            Save selection
          </button>
        </div>

        {selected.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {selected.map((application) => (
              <span
                key={application.id}
                className="inline-flex max-w-full items-center gap-2 rounded-full bg-indigo-50 px-3 py-1.5 text-xs text-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-200"
              >
                <span className="truncate">{application.name}</span>
                <button
                  type="button"
                  disabled={locked}
                  onClick={() => toggleApplication(application)}
                  aria-label={`Remove ${application.name}`}
                  className="rounded-full hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        <div className="relative mt-5">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search Start Menu desktop shortcuts"
            aria-label="Search installed desktop applications"
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs dark:border-slate-700 dark:bg-slate-950"
          />
        </div>

        <div className="mt-3 max-h-80 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
          {!companionStatus?.available ? (
            <p className="p-6 text-center text-xs text-slate-500">
              Connect the Windows companion to list supported desktop shortcuts.
            </p>
          ) : filteredApplications.length === 0 ? (
            <p className="p-6 text-center text-xs text-slate-500">
              {installedApplications.length === 0
                ? 'No supported executable shortcuts were found. Packaged Store apps and browser websites are not exposed as executable targets.'
                : 'No applications match this search.'}
            </p>
          ) : (
            filteredApplications.map((application) => {
              const checked = selectedIds.has(application.id.toLowerCase());
              return (
                <label
                  key={application.id}
                  className="flex cursor-pointer items-start gap-3 px-3 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={locked || (!checked && selected.length >= 20)}
                    onChange={() => toggleApplication(application)}
                    className="mt-0.5 h-4 w-4 accent-indigo-600"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-medium">{application.name}</span>
                    <span className="mt-0.5 block truncate font-mono text-[10px] text-slate-500">
                      {application.path}
                    </span>
                  </span>
                </label>
              );
            })
          )}
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Only Start Menu shortcuts pointing to an executable are listed. Packaged apps may be
            unsupported; selecting a browser executable affects that browser&apos;s network access
            as a whole, not only YouTube or a specific website. Other executable programs are not
            targeted.
          </p>
        </div>
      </section>
    </div>
  );
}
