import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  ChevronDown,
  Maximize2,
  Music2,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import type {
  AppSettings,
  SessionKind,
  WindowsApplicationTarget,
  WindowsCompanionStatus,
} from '../types/models';
import type { TimerRuntimeState } from './PomodoroView';

interface FullFocusModeProps {
  timer: TimerRuntimeState;
  settings: AppSettings;
  completed: boolean;
  musicTitle: string | null;
  musicPlaying: boolean;
  selectedApplications: WindowsApplicationTarget[];
  companionStatus: WindowsCompanionStatus;
  companionBusy: boolean;
  starting: boolean;
  restrictionError: string | null;
  onClose: () => void;
  onSelectMode: (mode: SessionKind) => void;
  onStart: () => void | Promise<boolean>;
  onPause: () => void;
  onReset: () => void;
  onOpenMusic: () => void;
  onConnectCompanion: () => void;
}

function formatTime(milliseconds: number): string {
  const totalSeconds = Math.ceil(milliseconds / 1000);
  return `${String(Math.floor(totalSeconds / 60)).padStart(2, '0')}:${String(totalSeconds % 60).padStart(2, '0')}`;
}

export function FullFocusMode({
  timer,
  settings,
  completed,
  musicTitle,
  musicPlaying,
  selectedApplications,
  companionStatus,
  companionBusy,
  starting,
  restrictionError,
  onClose,
  onSelectMode,
  onStart,
  onPause,
  onReset,
  onOpenMusic,
  onConnectCompanion,
}: FullFocusModeProps) {
  const [confirmStart, setConfirmStart] = useState(false);
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const duration = Math.max(1, timer.totalDurationMs);
  const progress = Math.max(0, Math.min(1, 1 - timer.remainingMs / duration));
  const radius = 150;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - progress);
  const modes: Array<{ id: SessionKind; label: string; minutes: number }> = [
    { id: 'focus', label: 'Focus', minutes: settings.focusMinutes },
    { id: 'short_break', label: 'Short break', minutes: settings.shortBreakMinutes },
    { id: 'long_break', label: 'Long break', minutes: settings.longBreakMinutes },
  ];

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Full Focus Mode"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex min-h-screen flex-col overflow-y-auto bg-[#070b18] text-white"
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="focus-glow focus-glow-one" />
        <div className="focus-glow focus-glow-two" />
      </div>

      <header className="relative z-10 flex items-center justify-between border-b border-white/10 px-5 py-4 sm:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300">
            <Maximize2 className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-semibold">Focus Flow</p>
            <p className="text-[11px] text-slate-400">Full Focus Mode</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-300 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
          <span className="hidden sm:inline">Exit focus view</span>
        </button>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-5 py-10">
        <div className="mb-7 flex flex-wrap items-center justify-center gap-2 rounded-full border border-white/10 bg-white/[0.04] p-1.5 backdrop-blur">
          {modes.map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => onSelectMode(mode.id)}
              className={`rounded-full px-4 py-2 text-xs font-medium transition ${
                timer.mode === mode.id
                  ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-950/40'
                  : 'text-slate-400 hover:bg-white/10 hover:text-white'
              }`}
            >
              {mode.label}
              <span className="ml-1.5 text-[10px] opacity-70">{mode.minutes}m</span>
            </button>
          ))}
        </div>

        <div className="relative flex h-[min(74vw,390px)] w-[min(74vw,390px)] items-center justify-center">
          <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 340 340">
            <circle cx="170" cy="170" r={radius} fill="none" stroke="rgba(255,255,255,.07)" strokeWidth="8" />
            <motion.circle
              cx="170"
              cy="170"
              r={radius}
              fill="none"
              stroke="url(#focus-ring-gradient)"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              animate={{ strokeDashoffset: offset }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
            />
            <defs>
              <linearGradient id="focus-ring-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#818cf8" />
                <stop offset="100%" stopColor="#2dd4bf" />
              </linearGradient>
            </defs>
          </svg>
          <div className="relative z-10 text-center">
            <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.32em] text-indigo-200/75">
              {timer.running ? 'Stay in the moment' : timer.mode.replace('_', ' ')}
            </p>
            <p className="font-mono text-6xl font-semibold tracking-tight tabular-nums sm:text-7xl">
              {formatTime(timer.remainingMs)}
            </p>
            <p className="mt-3 text-xs text-slate-400">
              {Math.round(progress * 100)}% complete
            </p>
          </div>
        </div>

        <div className="mt-8 flex items-center gap-3">
          {!timer.running ? (
            <button
              type="button"
              onClick={() => setConfirmStart(true)}
              className="inline-flex min-w-36 items-center justify-center gap-2 rounded-xl bg-indigo-500 px-7 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-950/40 transition hover:-translate-y-0.5 hover:bg-indigo-400"
            >
              <Play className="h-4 w-4 fill-current" />
              {timer.remainingMs < timer.totalDurationMs ? 'Resume focus' : 'Start focus'}
            </button>
          ) : (
            <button
              type="button"
              onClick={onPause}
              className="inline-flex min-w-36 items-center justify-center gap-2 rounded-xl bg-amber-400 px-7 py-3.5 text-sm font-semibold text-slate-950 shadow-lg shadow-amber-950/30 transition hover:-translate-y-0.5 hover:bg-amber-300"
            >
              <Pause className="h-4 w-4 fill-current" />
              Pause
            </button>
          )}
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-5 py-3.5 text-sm text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </button>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-xs text-slate-400">
          <span>Completed today: <strong className="text-slate-200">{timer.completedFocusCountToday}</strong></span>
          <button type="button" onClick={onOpenMusic} className="inline-flex items-center gap-1.5 hover:text-indigo-200">
            <Music2 className="h-3.5 w-3.5" />
            {musicPlaying ? `Playing ${musicTitle ?? 'local music'}` : 'Open Music Studio'}
          </button>
          <span>FocusX alerts pause while focus is active</span>
        </div>
      </main>

      <AnimatePresence>
        {confirmStart && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="focus-start-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[105] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8 }}
              className="w-full max-w-lg rounded-2xl border border-white/10 bg-slate-900 p-6 shadow-2xl"
            >
              <div className="flex items-start gap-3">
                <div className={`rounded-xl p-2 ${selectedApplications.length && timer.mode === 'focus' ? 'bg-indigo-400/15 text-indigo-300' : 'bg-emerald-400/15 text-emerald-300'}`}>
                  {selectedApplications.length && timer.mode === 'focus'
                    ? <ShieldAlert className="h-5 w-5" />
                    : <ShieldCheck className="h-5 w-5" />}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 id="focus-start-title" className="text-lg font-semibold">Review before starting</h2>
                  <p className="mt-1 text-sm leading-6 text-slate-400">
                    {timer.mode !== 'focus'
                      ? 'This is a break session. No application restrictions will be activated.'
                      : selectedApplications.length > 0
                        ? 'Only the selected executable network traffic will be blocked. Apps can still open, and per-app notifications are not muted.'
                        : 'No apps are selected, so this session will run without Windows application restrictions.'}
                  </p>
                </div>
              </div>

              {selectedApplications.length > 0 && timer.mode === 'focus' && (
                <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                    Selected applications ({selectedApplications.length})
                  </p>
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {selectedApplications.map((application) => (
                      <li key={application.id} className="rounded-full bg-white/10 px-2.5 py-1 text-xs text-slate-200">
                        {application.name}
                      </li>
                    ))}
                  </ul>
                  <p className={`mt-3 text-xs ${companionStatus.available && companionStatus.elevated ? 'text-emerald-300' : 'text-amber-300'}`}>
                    {companionStatus.available && companionStatus.elevated
                      ? 'Administrator permission is available. Firewall rules will be verified before the timer starts.'
                      : 'Windows companion permission is not ready. Connect it and approve the Windows Administrator prompt before starting.'}
                  </p>
                  {!(companionStatus.available && companionStatus.elevated) && (
                    <button
                      type="button"
                      disabled={companionBusy}
                      onClick={onConnectCompanion}
                      className="mt-3 rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-white hover:bg-white/10 disabled:opacity-40"
                    >
                      {companionBusy ? 'Connecting...' : 'Connect Windows companion'}
                    </button>
                  )}
                </div>
              )}

              {restrictionError && (
                <p role="alert" className="mt-3 rounded-lg bg-rose-950/50 p-3 text-xs text-rose-200">
                  {restrictionError}
                </p>
              )}

              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmStart(false)}
                  className="rounded-lg border border-white/10 px-4 py-2.5 text-xs font-medium text-slate-300 hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={
                    starting ||
                    Boolean(
                      timer.mode === 'focus' &&
                        selectedApplications.length > 0 &&
                        !(companionStatus.available && companionStatus.elevated)
                    )
                  }
                  onClick={async () => {
                    const started = await onStart();
                    if (started !== false) setConfirmStart(false);
                  }}
                  className="rounded-lg bg-indigo-500 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {starting ? 'Applying restrictions...' : 'Confirm and start'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {completed && (
          <motion.div
            initial={{ opacity: 0, scale: 0.85, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/70 p-5 backdrop-blur-sm"
          >
            <motion.div
              initial={{ rotate: -8 }}
              animate={{ rotate: 0, scale: [1, 1.035, 1] }}
              transition={{ duration: 0.65 }}
              className="w-full max-w-sm rounded-3xl border border-emerald-300/20 bg-slate-900 p-8 text-center shadow-2xl shadow-emerald-950/40"
            >
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <h2 className="mt-5 text-2xl font-semibold">Focus session complete</h2>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                Your completed session has been recorded. Take a short reset before the next block.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300"
              >
                Continue
                <ChevronDown className="h-4 w-4" />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
