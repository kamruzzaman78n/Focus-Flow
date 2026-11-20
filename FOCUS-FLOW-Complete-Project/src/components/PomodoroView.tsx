import React, { useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Pause,
  Play,
  RotateCcw,
  Sliders,
  AlertTriangle,
} from 'lucide-react';
import type {
  AppSettings,
  FocusSessionRecord,
  SessionKind,
  TaskItem,
} from '../types/models';

export interface TimerRuntimeState {
  mode: SessionKind;
  running: boolean;
  remainingMs: number;
  totalDurationMs: number;
  targetEndEpochMs: number | null;
  startedAtIso: string | null;
  completedFocusCountToday: number;
  linkedTaskId: number | null;
}

interface PomodoroViewProps {
  timer: TimerRuntimeState;
  settings: AppSettings;
  tasks: TaskItem[];
  sessions: FocusSessionRecord[];
  miniWindowOpen: boolean;
  onSelectMode: (mode: SessionKind) => void;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
  onLinkTask: (taskId: number | null) => void;
  onApplyCustomMinutes: (minutes: number) => void;
  onToggleMiniWindow: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
}

export const PomodoroView: React.FC<PomodoroViewProps> = ({
  timer,
  settings,
  tasks,
  sessions,
  miniWindowOpen,
  onSelectMode,
  onStart,
  onPause,
  onReset,
  onLinkTask,
  onApplyCustomMinutes,
  onToggleMiniWindow,
  onUpdateSettings,
}) => {
  const [customMinsInput, setCustomMinsInput] = useState<string>(
    String(Math.round(timer.totalDurationMs / 60000))
  );

  const totalSec = Math.ceil(timer.remainingMs / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const formattedTime = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const progressRatio =
    timer.totalDurationMs > 0
      ? Math.max(0, Math.min(1, 1 - timer.remainingMs / timer.totalDurationMs))
      : 0;

  const radius = 112;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progressRatio);

  const activeTasks = tasks.filter((t) => !t.completed);

  const modeLabels: Array<{ id: SessionKind; label: string; defaultMins: number }> = [
    { id: 'focus', label: 'Focus Session', defaultMins: settings.focusMinutes },
    { id: 'short_break', label: 'Short Break', defaultMins: settings.shortBreakMinutes },
    { id: 'long_break', label: 'Long Break', defaultMins: settings.longBreakMinutes },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Smart Pomodoro Timer
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Wall-clock epoch timestamp engine with automatic session recovery after reload
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleMiniWindow}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>{miniWindowOpen ? 'Hide Mini Floating Timer' : 'Open Mini Floating Timer'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Circular Countdown Panel */}
        <div className="lg:col-span-7 p-8 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col items-center">
          {/* Segmented Mode Selector */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 mb-8">
            {modeLabels.map((item) => {
              const active = timer.mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectMode(item.id)}
                  className={`px-4 py-2 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {item.label} ({item.defaultMins}m)
                </button>
              );
            })}
          </div>

          {/* Circular Progress Ring */}
          <div className="relative w-68 h-68 flex items-center justify-center mb-8">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 260 260">
              <circle
                cx="130"
                cy="130"
                r={radius}
                fill="none"
                strokeWidth="10"
                className="stroke-slate-200 dark:stroke-slate-800"
              />
              <circle
                cx="130"
                cy="130"
                r={radius}
                fill="none"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="stroke-indigo-600 dark:stroke-indigo-500 transition-all duration-150"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-5xl font-bold font-mono tabular-nums tracking-tight text-slate-900 dark:text-slate-50">
                {formattedTime}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 mt-2 capitalize">
                {timer.mode.replace('_', ' ')} ·{' '}
                {timer.running ? 'Counting down' : 'Ready / Paused'}
              </span>
            </div>
          </div>

          {/* Primary Controls */}
          <div className="flex items-center gap-3">
            {!timer.running ? (
              <button
                type="button"
                onClick={onStart}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>
                  {timer.remainingMs < timer.totalDurationMs && timer.remainingMs > 0
                    ? 'Resume'
                    : 'Start'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onPause}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Pause className="w-4 h-4 fill-current" />
                <span>Pause</span>
              </button>
            )}

            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset</span>
            </button>
          </div>

          {/* Cycle Progress Info */}
          <div className="w-full pt-6 mt-8 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span>
              Daily Completed Sessions:{' '}
              <strong className="font-mono text-slate-900 dark:text-slate-100">
                {timer.completedFocusCountToday}
              </strong>
            </span>
            <span>
              Long Break Cycle: Every{' '}
              <strong className="font-mono text-slate-900 dark:text-slate-100">
                {settings.sessionsBeforeLongBreak}
              </strong>{' '}
              focus blocks
            </span>
          </div>
        </div>

        {/* Right Column: Task Linker & Custom Duration */}
        <div className="lg:col-span-5 space-y-6">
          <div className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Link Session to Active Task
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Completed focus sessions automatically increment the selected task&apos;s session
              count and update your study goals.
            </p>
            <select
              value={timer.linkedTaskId ?? ''}
              onChange={(e) => onLinkTask(e.target.value ? Number(e.target.value) : null)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">General Unlinked Study Session</option>
              {activeTasks.map((t) => (
                <option key={t.id} value={t.id}>
                  [{t.priority}] {t.title} ({t.linkedSessions} sessions)
                </option>
              ))}
            </select>

            <label className="flex items-center justify-between pt-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
              <span>Automatic session transition</span>
              <input
                type="checkbox"
                checked={settings.autoTransition}
                onChange={(e) => onUpdateSettings({ autoTransition: e.target.checked })}
                className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
              />
            </label>
          </div>

          <div className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Custom Timer Duration
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Override the current session length (1 to 180 minutes) without altering saved defaults.
            </p>
            <div className="flex items-center gap-3">
              <input
                type="number"
                min={1}
                max={180}
                value={customMinsInput}
                onChange={(e) => setCustomMinsInput(e.target.value)}
                className="w-28 px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={() => {
                  const parsed = Math.max(1, Math.min(180, Number(customMinsInput) || 25));
                  setCustomMinsInput(String(parsed));
                  onApplyCustomMinutes(parsed);
                }}
                className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 hover:opacity-90 text-white dark:text-slate-900 text-xs font-semibold transition-opacity cursor-pointer whitespace-nowrap shrink-0"
              >
                Apply Minutes
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Session History Log */}
      <section className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">
          Session History
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pr-4 font-medium">Mode</th>
                <th className="py-2.5 px-4 font-medium">Task</th>
                <th className="py-2.5 px-4 font-medium">Outcome</th>
                <th className="py-2.5 px-4 font-medium text-right">Planned / Actual</th>
                <th className="py-2.5 pl-4 font-medium text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {sessions.slice(0, 10).map((s) => {
                const task = tasks.find((t) => t.id === s.taskId);
                return (
                  <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 pr-4 font-medium text-slate-900 dark:text-slate-100 capitalize">
                      {s.sessionType.replace('_', ' ')}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 dark:text-slate-400 truncate max-w-xs">
                      {task ? task.title : 'Unlinked Focus Block'}
                    </td>
                    <td className="py-2.5 px-4 text-xs">
                      {s.status === 'completed' ? (
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Completed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Interrupted
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {s.plannedMinutes}m / {s.actualMinutes}m
                    </td>
                    <td className="py-2.5 pl-4 text-right font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
                      {new Date(s.endedAt).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
