import React from 'react';
import { Maximize2, Pause, Play, X } from 'lucide-react';
import type { TimerRuntimeState } from './PomodoroView';

interface FloatingMiniTimerProps {
  timer: TimerRuntimeState;
  visible: boolean;
  onStart: () => void;
  onPause: () => void;
  onExpand: () => void;
  onClose: () => void;
}

export const FloatingMiniTimer: React.FC<FloatingMiniTimerProps> = ({
  timer,
  visible,
  onStart,
  onPause,
  onExpand,
  onClose,
}) => {
  if (!visible) return null;

  const totalSec = Math.ceil(timer.remainingMs / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  return (
    <div
      role="region"
      aria-label="Mini Floating Timer"
      className="fixed bottom-5 right-5 z-40 w-72 p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-lg"
    >
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-slate-800">
        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 capitalize">
          {timer.mode.replace('_', ' ')}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onExpand}
            title="Return to full Pomodoro view"
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            title="Close mini timer"
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="pt-3 flex items-center justify-between gap-3">
        <div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            {formatted}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            {timer.running ? 'Session active' : 'Paused'}
          </div>
        </div>

        <button
          type="button"
          onClick={timer.running ? onPause : onStart}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          {timer.running ? (
            <>
              <Pause className="w-3.5 h-3.5 fill-current" />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Start</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
