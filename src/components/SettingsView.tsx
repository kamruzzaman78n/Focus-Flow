import React, { useRef, useState } from 'react';
import { Download, Info, Moon, Sun, Upload } from 'lucide-react';
import type { AppSettings, WorkspaceSnapshot } from '../types/models';
import { api } from '../services/api';

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onBackupImported: (snapshot: WorkspaceSnapshot) => void;
  onNotify: (title: string, message: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onUpdateSettings,
  onBackupImported,
  onNotify,
}) => {
  const [focusMins, setFocusMins] = useState(settings.focusMinutes);
  const [shortBreak, setShortBreak] = useState(settings.shortBreakMinutes);
  const [longBreak, setLongBreak] = useState(settings.longBreakMinutes);
  const [cycleCount, setCycleCount] = useState(settings.sessionsBeforeLongBreak);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleExportBackup = async () => {
    const data = await api.exportBackup();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `focusflow-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Backup Exported', 'SQLite workspace snapshot downloaded as JSON.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const snap = parsed.snapshot || parsed;
      const updated = await api.importBackup(snap);
      onBackupImported(updated);
      onNotify('Backup Restored', 'Tasks and study notes restored into focusflow.db.');
    } catch (err) {
      onNotify(
        'Import Failed',
        err instanceof Error ? err.message : 'Invalid JSON backup file.'
      );
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          Settings &amp; Preferences
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
          Customize workspace theme, Pomodoro intervals, wellness notifications, and database
          backups
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Theme & Appearance */}
        <section className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Appearance &amp; Theme
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Switch between high-contrast Dark Navy and clean Daylight surfaces.
          </p>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onUpdateSettings({ theme: 'dark' })}
              className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                settings.theme === 'dark'
                  ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300'
                  : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <Moon className="w-4 h-4" />
              <span>Dark Navy Theme</span>
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ theme: 'light' })}
              className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                settings.theme === 'light'
                  ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                  : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <Sun className="w-4 h-4" />
              <span>Light Daylight Theme</span>
            </button>
          </div>
        </section>

        {/* Notifications & Wellness Reminders */}
        <section className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Notifications &amp; Digital Wellness Alerts
          </h2>
          <div className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
            <label className="flex items-center justify-between cursor-pointer">
              <span>Session completion chimes &amp; floating alerts</span>
              <input
                type="checkbox"
                checked={settings.notificationsEnabled}
                onChange={(e) => onUpdateSettings({ notificationsEnabled: e.target.checked })}
                className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span>Pomodoro break and session reminders</span>
              <input
                type="checkbox"
                checked={settings.breakReminders}
                onChange={(e) => onUpdateSettings({ breakReminders: e.target.checked })}
                className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span>Upcoming task deadline alerts</span>
              <input
                type="checkbox"
                checked={settings.deadlineReminders}
                onChange={(e) => onUpdateSettings({ deadlineReminders: e.target.checked })}
                className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
              />
            </label>
          </div>
          <div className="flex gap-2 rounded-lg border border-indigo-200 bg-indigo-50/70 p-3 text-xs leading-relaxed text-indigo-900 dark:border-indigo-900/60 dark:bg-indigo-950/30 dark:text-indigo-200">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              FocusX controls only its own alerts. To quiet other Windows apps, open
              Windows Settings &gt; System &gt; Notifications &gt; Do not disturb and configure
              its schedule. FocusX does not silence WhatsApp or other applications.
            </p>
          </div>
        </section>

        {/* Default Pomodoro Customization */}
        <section className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Default Pomodoro Durations
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                Focus Session (mins)
              </label>
              <input
                type="number"
                min={5}
                max={120}
                value={focusMins}
                onChange={(e) => setFocusMins(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                Short Break (mins)
              </label>
              <input
                type="number"
                min={1}
                max={30}
                value={shortBreak}
                onChange={(e) => setShortBreak(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                Long Break (mins)
              </label>
              <input
                type="number"
                min={5}
                max={60}
                value={longBreak}
                onChange={(e) => setLongBreak(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                Sessions Before Long Break
              </label>
              <input
                type="number"
                min={2}
                max={8}
                value={cycleCount}
                onChange={(e) => setCycleCount(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onUpdateSettings({
                focusMinutes: focusMins,
                shortBreakMinutes: shortBreak,
                longBreakMinutes: longBreak,
                sessionsBeforeLongBreak: cycleCount,
              });
              onNotify('Timer Defaults Saved', 'Pomodoro configuration persisted to SQLite.');
            }}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
          >
            Save Timer Defaults
          </button>
        </section>

        {/* Data Privacy, Backup & Application Info */}
        <section className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              SQLite Backup, Restore &amp; Privacy
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              All tasks, focus sessions, habits, goals, and reflections are stored locally inside{' '}
              <code className="font-mono">focusflow.db</code>. Export a portable JSON snapshot at
              any time or restore from an existing backup.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="/FOCUS-FLOW-Complete-Project.zip"
                download="FOCUS-FLOW-Complete-Project.zip"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Complete Project (.zip)</span>
              </a>

              <button
                type="button"
                onClick={handleExportBackup}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export SQLite Backup (.json)</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-medium cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Restore Backup</span>
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-start gap-2.5 text-xs text-slate-500 dark:text-slate-400">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-indigo-600 dark:text-indigo-400" />
            <span>
              Focus Flow v1.0 · University BSc Software Development Suite · SQLite 10-Table Schema +
              Java 21 / JavaFX 21 Desktop Source Included.
            </span>
          </div>
        </section>
      </div>
    </div>
  );
};
