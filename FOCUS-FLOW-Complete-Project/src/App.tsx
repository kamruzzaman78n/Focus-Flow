import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Bell,
  Calendar,
  CheckSquare,
  Code2,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Menu,
  Music,
  Play,
  Settings,
  Shield,
  Target,
  Timer,
  X,
} from 'lucide-react';
import { api } from './services/api';
import { ambientAudio } from './services/audioEngine';
import type { SoundTrackId } from './services/audioEngine';
import type {
  AppSettings,
  ModuleId,
  NotificationToast,
  SessionKind,
  WorkspaceSnapshot,
} from './types/models';
import { DashboardView } from './components/DashboardView';
import { PomodoroView } from './components/PomodoroView';
import type { TimerRuntimeState } from './components/PomodoroView';
import { FloatingMiniTimer } from './components/FloatingMiniTimer';
import { DeepFocusBlockerView } from './components/DeepFocusBlockerView';
import { CalendarView, TaskManagerView } from './components/TasksCalendarView';
import { HabitsGoalsView } from './components/HabitsGoalsView';
import { StudyAssistantView } from './components/StudyAssistantView';
import { MusicStudioView, NotesJournalView } from './components/MusicNotesView';
import { AnalyticsAchievementsView } from './components/AnalyticsAchievementsView';
import { JavaFxGuideView } from './components/JavaFxGuideView';
import { SettingsView } from './components/SettingsView';

const USER_AVATAR = '/src/assets/images/avatar_student_user_1794491250474.jpg';
const TIMER_STORAGE_KEY = 'focusflow_timer_v1';

const NAV_GROUPS: Array<{
  heading: string;
  items: Array<{ id: ModuleId; label: string; icon: React.ComponentType<{ className?: string }> }>;
}> = [
  {
    heading: 'Focus & Execution',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'pomodoro', label: 'Pomodoro Timer', icon: Timer },
      { id: 'deep-focus', label: 'Deep Focus & Blocker', icon: Shield },
      { id: 'tasks', label: 'Task Manager', icon: CheckSquare },
      { id: 'calendar', label: 'Study Calendar', icon: Calendar },
    ],
  },
  {
    heading: 'Wellness & Growth',
    items: [
      { id: 'habits-goals', label: 'Habits & Goals', icon: Target },
      { id: 'assistant', label: 'Study Assistant', icon: GraduationCap },
      { id: 'music', label: 'Music Studio', icon: Music },
      { id: 'notes', label: 'Notes & Journal', icon: FileText },
      { id: 'analytics', label: 'Analytics & Awards', icon: BarChart3 },
    ],
  },
  {
    heading: 'Academic & System',
    items: [
      { id: 'javafx-guide', label: 'JavaFX & BSc Guide', icon: Code2 },
      { id: 'settings', label: 'Settings', icon: Settings },
    ],
  },
];

const MODULE_TITLES: Record<ModuleId, string> = {
  dashboard: 'Dashboard',
  pomodoro: 'Smart Pomodoro Timer',
  'deep-focus': 'Deep Focus & Website Blocker',
  tasks: 'Task Manager',
  calendar: 'Study Calendar',
  'habits-goals': 'Habits & Study Goals',
  assistant: 'Study Assistant',
  music: 'Music Studio',
  notes: 'Notes & Journal',
  analytics: 'Analytics & Achievements',
  'javafx-guide': 'JavaFX 21 & BSc Blueprint',
  settings: 'Settings',
};

export function App() {
  const [snapshot, setSnapshot] = useState<WorkspaceSnapshot | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState<boolean>(false);
  const [avatarFailed, setAvatarFailed] = useState<boolean>(false);

  // Notifications & Floating Toast
  const [notifications, setNotifications] = useState<NotificationToast[]>([]);
  const [notifDrawerOpen, setNotifDrawerOpen] = useState<boolean>(false);
  const [activeToast, setActiveToast] = useState<NotificationToast | null>(null);

  // Audio Studio state
  const [activeTrack, setActiveTrack] = useState<SoundTrackId | null>(null);
  const [audioPlaying, setAudioPlaying] = useState<boolean>(false);
  const [audioVolume, setAudioVolume] = useState<number>(65);

  // Timestamp-based Pomodoro Timer state
  const [timer, setTimer] = useState<TimerRuntimeState>(() => {
    try {
      const raw = localStorage.getItem(TIMER_STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as TimerRuntimeState;
        if (saved.running && saved.targetEndEpochMs) {
          const left = Math.max(0, saved.targetEndEpochMs - Date.now());
          return { ...saved, remainingMs: left, running: left > 0 };
        }
        return saved;
      }
    } catch {
      // Ignore malformed storage
    }
    return {
      mode: 'focus',
      running: false,
      remainingMs: 25 * 60 * 1000,
      totalDurationMs: 25 * 60 * 1000,
      targetEndEpochMs: null,
      startedAtIso: null,
      completedFocusCountToday: 0,
      linkedTaskId: null,
    };
  });

  const [miniWindowPinned, setMiniWindowPinned] = useState<boolean>(false);

  // Strict Deep Focus state
  const [deepFocusActive, setDeepFocusActive] = useState<boolean>(false);
  const [deepFocusTargetEpoch, setDeepFocusTargetEpoch] = useState<number | null>(null);
  const [deepFocusTotalMs, setDeepFocusTotalMs] = useState<number>(45 * 60 * 1000);
  const [deepFocusRemainingMs, setDeepFocusRemainingMs] = useState<number>(45 * 60 * 1000);
  const [deepFocusStartedIso, setDeepFocusStartedIso] = useState<string | null>(null);

  const pushNotification = useCallback(
    (
      title: string,
      message: string,
      category: NotificationToast['category'] = 'wellness'
    ) => {
      const item: NotificationToast = {
        id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title,
        message,
        category,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        read: false,
      };
      setNotifications((prev) => [item, ...prev.slice(0, 24)]);
      setActiveToast(item);
    },
    []
  );

  useEffect(() => {
    if (!activeToast) return;
    const t = window.setTimeout(() => setActiveToast(null), 4200);
    return () => window.clearTimeout(t);
  }, [activeToast]);

  // Bootstrap workspace data from SQLite
  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await api.bootstrap();
      setSnapshot(data);
      setAudioVolume(data.settings.defaultVolume);
      ambientAudio.setVolume(data.settings.defaultVolume);

      const todayIso = new Date().toISOString().slice(0, 10);
      const todayStat = data.dailyStatistics.find((d) => d.date === todayIso);
      if (todayStat) {
        setTimer((prev) => ({
          ...prev,
          completedFocusCountToday: todayStat.pomodoroCount,
        }));
      }

      if (data.settings.deadlineReminders) {
        const dueSoon = data.tasks.filter((t) => !t.completed && t.deadline <= todayIso);
        if (dueSoon.length > 0) {
          setNotifications((prev) =>
            prev.length === 0
              ? [
                  {
                    id: 'init-deadline',
                    title: 'Upcoming Deadline Reminder',
                    message: `${dueSoon.length} pending task(s) are due today or overdue.`,
                    category: 'task',
                    timestamp: new Date().toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    }),
                    read: false,
                  },
                ]
              : prev
          );
        }
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load Focus Flow workspace.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  // Sync Dark/Light theme class on <html>
  useEffect(() => {
    if (!snapshot) return;
    document.documentElement.classList.toggle('dark', snapshot.settings.theme === 'dark');
  }, [snapshot]);

  // Persist Pomodoro timer state to localStorage for restart recovery
  useEffect(() => {
    try {
      localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(timer));
    } catch {
      // Ignore quota errors
    }
  }, [timer]);

  const settingsRef = useRef<AppSettings | null>(null);
  settingsRef.current = snapshot?.settings ?? null;

  // Drift-free Pomodoro countdown loop using wall-clock epoch timestamps
  useEffect(() => {
    if (!timer.running || !timer.targetEndEpochMs) return;

    const interval = window.setInterval(() => {
      const now = Date.now();
      const remaining = Math.max(0, (timer.targetEndEpochMs ?? now) - now);

      if (remaining > 0) {
        setTimer((prev) => ({ ...prev, remainingMs: remaining }));
      } else {
        window.clearInterval(interval);
        const cfg = settingsRef.current;
        const plannedMins = Math.max(1, Math.round(timer.totalDurationMs / 60000));

        if (cfg?.notificationsEnabled !== false) {
          ambientAudio.playCompletionChime();
        }
        if (timer.mode === 'focus' && cfg?.autoPauseMusic) {
          ambientAudio.stop();
          setAudioPlaying(false);
        }

        // Persist completed session to SQLite
        void api
          .logSession({
            taskId: timer.linkedTaskId,
            sessionType: timer.mode,
            plannedMinutes: plannedMins,
            actualMinutes: plannedMins,
            status: 'completed',
            startedAt: timer.startedAtIso || undefined,
            endedAt: new Date().toISOString(),
          })
          .then((updated) => setSnapshot(updated))
          .catch(() => {});

        const nextFocusCount =
          timer.mode === 'focus'
            ? timer.completedFocusCountToday + 1
            : timer.completedFocusCountToday;

        const cycleTarget = cfg?.sessionsBeforeLongBreak ?? 4;
        let nextMode: SessionKind = 'focus';
        if (timer.mode === 'focus') {
          nextMode = nextFocusCount % cycleTarget === 0 ? 'long_break' : 'short_break';
        } else {
          nextMode = 'focus';
        }

        const nextMins =
          nextMode === 'focus'
            ? cfg?.focusMinutes ?? 25
            : nextMode === 'short_break'
              ? cfg?.shortBreakMinutes ?? 5
              : cfg?.longBreakMinutes ?? 15;

        const autoStart = Boolean(cfg?.autoTransition);
        const nextTotalMs = nextMins * 60 * 1000;

        pushNotification(
          timer.mode === 'focus' ? 'Focus Session Complete' : 'Break Finished',
          timer.mode === 'focus'
            ? `Logged ${plannedMins}m to SQLite. Time for a ${nextMode.replace('_', ' ')} (${nextMins}m).`
            : 'Break finished. Ready for your next focused study sprint.',
          'session'
        );

        setTimer({
          mode: nextMode,
          running: autoStart,
          remainingMs: nextTotalMs,
          totalDurationMs: nextTotalMs,
          targetEndEpochMs: autoStart ? Date.now() + nextTotalMs : null,
          startedAtIso: autoStart ? new Date().toISOString() : null,
          completedFocusCountToday: nextFocusCount,
          linkedTaskId: timer.linkedTaskId,
        });
      }
    }, 250);

    return () => window.clearInterval(interval);
  }, [timer, pushNotification]);

  // Strict Deep Focus countdown loop
  useEffect(() => {
    if (!deepFocusActive || !deepFocusTargetEpoch) return;

    const interval = window.setInterval(() => {
      const left = Math.max(0, deepFocusTargetEpoch - Date.now());
      setDeepFocusRemainingMs(left);

      if (left === 0) {
        window.clearInterval(interval);
        setDeepFocusActive(false);
        setDeepFocusTargetEpoch(null);
        ambientAudio.playCompletionChime();
        if (settingsRef.current?.autoPauseMusic) {
          ambientAudio.stop();
          setAudioPlaying(false);
        }
        const mins = Math.max(1, Math.round(deepFocusTotalMs / 60000));
        void api
          .logSession({
            sessionType: 'deep_focus',
            plannedMinutes: mins,
            actualMinutes: mins,
            status: 'completed',
            startedAt: deepFocusStartedIso || undefined,
            endedAt: new Date().toISOString(),
            notes: 'Completed strict Deep Focus sprint',
          })
          .then((updated) => {
            setSnapshot(updated);
            pushNotification(
              'Deep Focus Sprint Completed',
              `${mins} uninterrupted minutes saved to focusflow.db.`,
              'session'
            );
          });
      }
    }, 250);

    return () => window.clearInterval(interval);
  }, [deepFocusActive, deepFocusTargetEpoch, deepFocusTotalMs, deepFocusStartedIso, pushNotification]);

  const handleNavigate = (target: ModuleId) => {
    if (deepFocusActive && target !== 'deep-focus') {
      pushNotification(
        'Deep Focus Navigation Locked',
        'Complete your strict focus sprint or use Emergency Unlock to switch modules.',
        'wellness'
      );
      return;
    }
    setActiveModule(target);
    setMobileSidebarOpen(false);
  };

  const selectPomodoroMode = (mode: SessionKind) => {
    if (!snapshot) return;
    const mins =
      mode === 'focus'
        ? snapshot.settings.focusMinutes
        : mode === 'short_break'
          ? snapshot.settings.shortBreakMinutes
          : snapshot.settings.longBreakMinutes;
    const ms = mins * 60 * 1000;
    setTimer((prev) => ({
      ...prev,
      mode,
      running: false,
      remainingMs: ms,
      totalDurationMs: ms,
      targetEndEpochMs: null,
      startedAtIso: null,
    }));
  };

  const startPomodoro = () => {
    setTimer((prev) => {
      const duration = prev.remainingMs > 0 ? prev.remainingMs : prev.totalDurationMs;
      return {
        ...prev,
        running: true,
        remainingMs: duration,
        targetEndEpochMs: Date.now() + duration,
        startedAtIso: prev.startedAtIso || new Date().toISOString(),
      };
    });
  };

  const pausePomodoro = () => {
    setTimer((prev) => ({
      ...prev,
      running: false,
      remainingMs: prev.targetEndEpochMs
        ? Math.max(0, prev.targetEndEpochMs - Date.now())
        : prev.remainingMs,
      targetEndEpochMs: null,
    }));
  };

  const resetPomodoro = () => {
    setTimer((prev) => ({
      ...prev,
      running: false,
      remainingMs: prev.totalDurationMs,
      targetEndEpochMs: null,
      startedAtIso: null,
    }));
  };

  const quickStartFocusWithTask = (taskId?: number | null) => {
    if (!snapshot) return;
    const ms = snapshot.settings.focusMinutes * 60 * 1000;
    setTimer((prev) => ({
      ...prev,
      mode: 'focus',
      running: true,
      remainingMs: ms,
      totalDurationMs: ms,
      targetEndEpochMs: Date.now() + ms,
      startedAtIso: new Date().toISOString(),
      linkedTaskId: taskId !== undefined ? taskId : prev.linkedTaskId,
    }));
    setActiveModule('pomodoro');
  };

  const handleUpdateSettings = async (patch: Partial<AppSettings>) => {
    const updated = await api.updateSettings(patch);
    setSnapshot(updated);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
        <div className="w-full max-w-md p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="h-5 w-40 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
          <div className="h-3.5 w-full bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
          <div className="h-3.5 w-3/4 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
        </div>
      </div>
    );
  }

  if (loadError || !snapshot) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
        <div className="max-w-md w-full p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 text-center">
          <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Workspace Initialization Error
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {loadError || 'Unable to connect to local SQLite service.'}
          </p>
          <button
            type="button"
            onClick={() => void loadWorkspace()}
            className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  const unreadCount = notifications.filter((n) => !n.read).length;
  const showFloatingMini =
    miniWindowPinned || (timer.running && activeModule !== 'pomodoro');

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Mobile Sidebar Backdrop */}
      {mobileSidebarOpen && (
        <div
          onClick={() => setMobileSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/60 lg:hidden"
        />
      )}

      {/* Left Sidebar Navigation (264px Desktop Width) */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-66 shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between transition-transform duration-150 ${
          mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-5 space-y-6 overflow-y-auto">
          {/* Brand Header */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => handleNavigate('dashboard')}
              className="flex items-center gap-2.5 text-left cursor-pointer"
            >
              <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold text-sm">
                FF
              </div>
              <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap">
                Focus Flow
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Close navigation"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Nav Groups */}
          <nav className="space-y-5" aria-label="Workspace modules">
            {NAV_GROUPS.map((group) => (
              <div key={group.heading} className="space-y-1">
                <p className="px-3 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                  {group.heading}
                </p>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeModule === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavigate(item.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        {/* User Profile Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center gap-3">
          {!avatarFailed ? (
            <img
              src={USER_AVATAR}
              alt={snapshot.user.name}
              referrerPolicy="no-referrer"
              onError={() => setAvatarFailed(true)}
              className="w-9 h-9 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
              AR
            </div>
          )}
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
              {snapshot.user.name}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              BSc Software Dev
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb on Left, Primary Actions on Right */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-8 px-6 py-3.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-slate-500 dark:text-slate-400 truncate">
              <span className="hidden sm:inline">Focus Flow / Workspace / </span>
              <strong className="font-semibold text-slate-900 dark:text-slate-100">
                {MODULE_TITLES[activeModule]}
              </strong>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                setNotifDrawerOpen((prev) => !prev);
                setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
              }}
              aria-label="Open notifications"
              className="relative inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Bell className="w-4 h-4" />
              <span className="hidden sm:inline">Alerts</span>
              {unreadCount > 0 && (
                <span className="font-mono tabular-nums text-indigo-600 dark:text-indigo-400 font-bold">
                  ({unreadCount})
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => quickStartFocusWithTask()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Start Focus</span>
            </button>
          </div>
        </header>

        {/* Notification Popover Drawer */}
        {notifDrawerOpen && (
          <div className="fixed right-6 top-16 z-50 w-88 max-w-[calc(100vw-2rem)] p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
              <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Workspace Notifications
              </span>
              <button
                type="button"
                onClick={() => setNotifDrawerOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
              >
                Close
              </button>
            </div>
            {notifications.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                No recent notifications.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-72 overflow-y-auto">
                {notifications.map((n) => (
                  <div key={n.id} className="py-2.5 space-y-0.5">
                    <div className="flex items-center justify-between text-xs">
                      <strong className="text-slate-900 dark:text-slate-100">{n.title}</strong>
                      <span className="font-mono tabular-nums text-[11px] text-slate-400">
                        {n.timestamp}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400">{n.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Active Module Viewport */}
        <main className="flex-1 p-6 lg:p-8 max-w-[1320px] w-full mx-auto">
          {activeModule === 'dashboard' && (
            <DashboardView
              user={snapshot.user}
              tasks={snapshot.tasks}
              sessions={snapshot.sessions}
              habits={snapshot.habits}
              dailyStatistics={snapshot.dailyStatistics}
              onNavigate={handleNavigate}
              onQuickStartFocus={quickStartFocusWithTask}
              onToggleTaskComplete={(task) => {
                void api
                  .updateTask(task.id, { completed: !task.completed })
                  .then((u) => {
                    setSnapshot(u);
                    pushNotification(
                      'Task Completed',
                      `"${task.title}" marked complete in SQLite.`,
                      'task'
                    );
                  });
              }}
            />
          )}

          {activeModule === 'pomodoro' && (
            <PomodoroView
              timer={timer}
              settings={snapshot.settings}
              tasks={snapshot.tasks}
              sessions={snapshot.sessions}
              miniWindowOpen={miniWindowPinned}
              onSelectMode={selectPomodoroMode}
              onStart={startPomodoro}
              onPause={pausePomodoro}
              onReset={resetPomodoro}
              onLinkTask={(taskId) => setTimer((prev) => ({ ...prev, linkedTaskId: taskId }))}
              onApplyCustomMinutes={(mins) => {
                const ms = mins * 60 * 1000;
                setTimer((prev) => ({
                  ...prev,
                  running: false,
                  remainingMs: ms,
                  totalDurationMs: ms,
                  targetEndEpochMs: null,
                  startedAtIso: null,
                }));
                pushNotification('Custom Timer Set', `Countdown updated to ${mins} minutes.`, 'session');
              }}
              onToggleMiniWindow={() => setMiniWindowPinned((p) => !p)}
              onUpdateSettings={(patch) => void handleUpdateSettings(patch)}
            />
          )}

          {activeModule === 'deep-focus' && (
            <DeepFocusBlockerView
              settings={snapshot.settings}
              blockedWebsites={snapshot.blockedWebsites}
              deepFocusActive={deepFocusActive}
              deepFocusRemainingMs={deepFocusRemainingMs}
              deepFocusTotalMs={deepFocusTotalMs}
              activeTrack={activeTrack}
              audioPlaying={audioPlaying}
              onStartDeepFocus={(mins, track) => {
                const ms = mins * 60 * 1000;
                setDeepFocusTotalMs(ms);
                setDeepFocusRemainingMs(ms);
                setDeepFocusStartedIso(new Date().toISOString());
                setDeepFocusTargetEpoch(Date.now() + ms);
                setDeepFocusActive(true);
                void handleUpdateSettings({ blockerActive: true });
                if (track) {
                  ambientAudio.play(track);
                  setActiveTrack(track);
                  setAudioPlaying(true);
                }
                pushNotification(
                  'Deep Focus Engaged',
                  `Navigation locked for ${mins} minutes under ${snapshot.settings.activeBlockerProfile}.`,
                  'session'
                );
              }}
              onEmergencyUnlockDeepFocus={() => {
                const elapsedMs = Math.max(60000, deepFocusTotalMs - deepFocusRemainingMs);
                const elapsedMins = Math.round(elapsedMs / 60000);
                const plannedMins = Math.round(deepFocusTotalMs / 60000);
                setDeepFocusActive(false);
                setDeepFocusTargetEpoch(null);
                ambientAudio.stop();
                setAudioPlaying(false);
                void api
                  .logSession({
                    sessionType: 'deep_focus',
                    plannedMinutes: plannedMins,
                    actualMinutes: elapsedMins,
                    status: 'interrupted',
                    startedAt: deepFocusStartedIso || undefined,
                    endedAt: new Date().toISOString(),
                    notes: 'Emergency unlock triggered before completion',
                  })
                  .then((u) => {
                    setSnapshot(u);
                    pushNotification(
                      'Session Interrupted',
                      'Emergency unlock recorded in SQLite Sessions history.',
                      'wellness'
                    );
                  });
              }}
              onUpdateSettings={(patch) => void handleUpdateSettings(patch)}
              onAddBlockedSite={(domain, category, profiles) => {
                void api
                  .addBlockedSite({ domain, category, profiles })
                  .then((u) => {
                    setSnapshot(u);
                    pushNotification('Domain Added', `${domain} added to Website Blocker.`, 'wellness');
                  })
                  .catch((e) =>
                    pushNotification('Invalid Domain', e instanceof Error ? e.message : 'Error', 'wellness')
                  );
              }}
              onToggleBlockedSite={(site) => {
                void api
                  .updateBlockedSite(site.id, { enabled: !site.enabled })
                  .then((u) => setSnapshot(u));
              }}
              onDeleteBlockedSite={(id) => {
                void api.deleteBlockedSite(id).then((u) => setSnapshot(u));
              }}
              onRestoreAllWebsites={() => {
                void api.restoreAllWebsites().then((u) => {
                  setSnapshot(u);
                  pushNotification(
                    'All Websites Restored',
                    'Active website blocking rules have been safely disabled.',
                    'wellness'
                  );
                });
              }}
            />
          )}

          {activeModule === 'tasks' && (
            <TaskManagerView
              tasks={snapshot.tasks}
              onCreateTask={(data) => {
                void api.createTask(data).then((u) => {
                  setSnapshot(u);
                  pushNotification('Task Created', `"${data.title}" saved to SQLite.`, 'task');
                });
              }}
              onUpdateTask={(id, data) => {
                void api.updateTask(id, data).then((u) => setSnapshot(u));
              }}
              onDeleteTask={(id) => {
                void api.deleteTask(id).then((u) => setSnapshot(u));
              }}
              onStartFocusOnTask={(taskId) => quickStartFocusWithTask(taskId)}
            />
          )}

          {activeModule === 'calendar' && (
            <CalendarView
              tasks={snapshot.tasks}
              sessions={snapshot.sessions}
              onStartFocusOnTask={(taskId) => quickStartFocusWithTask(taskId)}
            />
          )}

          {activeModule === 'habits-goals' && (
            <HabitsGoalsView
              habits={snapshot.habits}
              goals={snapshot.goals}
              onCreateHabit={(data) => {
                void api.createHabit(data).then((u) => {
                  setSnapshot(u);
                  pushNotification('Habit Added', `"${data.title}" added to daily tracker.`, 'habit');
                });
              }}
              onUpdateHabit={(id, data) => {
                void api.updateHabit(id, data).then((u) => setSnapshot(u));
              }}
              onToggleHabitDate={(id, date) => {
                void api.toggleHabitDate(id, date).then((u) => setSnapshot(u));
              }}
              onDeleteHabit={(id) => {
                void api.deleteHabit(id).then((u) => setSnapshot(u));
              }}
              onCreateGoal={(data) => {
                void api.createGoal(data).then((u) => {
                  setSnapshot(u);
                  pushNotification('Goal Created', `"${data.title}" added to Study Goals.`, 'goal');
                });
              }}
              onUpdateGoalHours={(id, loggedHours) => {
                void api.updateGoal(id, { loggedHours }).then((u) => setSnapshot(u));
              }}
              onDeleteGoal={(id) => {
                void api.deleteGoal(id).then((u) => setSnapshot(u));
              }}
            />
          )}

          {activeModule === 'assistant' && (
            <StudyAssistantView
              language={snapshot.settings.language}
              onChangeLanguage={(lang) => void handleUpdateSettings({ language: lang })}
            />
          )}

          {activeModule === 'music' && (
            <MusicStudioView
              activeTrack={activeTrack}
              playing={audioPlaying}
              volume={audioVolume}
              settings={snapshot.settings}
              onPlayTrack={(track) => {
                ambientAudio.play(track);
                setActiveTrack(track);
                setAudioPlaying(true);
              }}
              onStopAudio={() => {
                ambientAudio.stop();
                setAudioPlaying(false);
              }}
              onChangeVolume={(vol) => {
                setAudioVolume(vol);
                ambientAudio.setVolume(vol);
                void api.updateSettings({ defaultVolume: vol }).then((u) => setSnapshot(u));
              }}
              onUpdateSettings={(patch) => void handleUpdateSettings(patch)}
            />
          )}

          {activeModule === 'notes' && (
            <NotesJournalView
              notes={snapshot.notes}
              onCreateNote={(data) => {
                void api.createNote(data).then((u) => {
                  setSnapshot(u);
                  pushNotification('Entry Saved', `"${data.title}" stored in SQLite Notes.`, 'wellness');
                });
              }}
              onUpdateNote={(id, data) => {
                void api.updateNote(id, data).then((u) => {
                  setSnapshot(u);
                  pushNotification('Entry Updated', 'Changes persisted to SQLite.', 'wellness');
                });
              }}
              onDeleteNote={(id) => {
                void api.deleteNote(id).then((u) => setSnapshot(u));
              }}
            />
          )}

          {activeModule === 'analytics' && (
            <AnalyticsAchievementsView
              user={snapshot.user}
              dailyStatistics={snapshot.dailyStatistics}
              sessions={snapshot.sessions}
              tasks={snapshot.tasks}
              achievements={snapshot.achievements}
            />
          )}

          {activeModule === 'javafx-guide' && <JavaFxGuideView />}

          {activeModule === 'settings' && (
            <SettingsView
              settings={snapshot.settings}
              onUpdateSettings={(patch) => void handleUpdateSettings(patch)}
              onBackupImported={(updated) => setSnapshot(updated)}
              onNotify={(title, msg) => pushNotification(title, msg, 'wellness')}
            />
          )}
        </main>
      </div>

      {/* Always-On-Top Mini Floating Timer */}
      <FloatingMiniTimer
        timer={timer}
        visible={showFloatingMini}
        onStart={startPomodoro}
        onPause={pausePomodoro}
        onExpand={() => {
          setActiveModule('pomodoro');
          setMiniWindowPinned(false);
        }}
        onClose={() => setMiniWindowPinned(false)}
      />

      {/* Non-Blocking Floating Toast Notification */}
      {activeToast && snapshot.settings.notificationsEnabled && (
        <div
          role="status"
          className="fixed top-18 right-6 z-50 max-w-sm p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-lg flex items-start justify-between gap-3"
        >
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              {activeToast.title}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {activeToast.message}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveToast(null)}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}

export default App;
