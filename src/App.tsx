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
  LogOut,
  Maximize2,
  Menu,
  Music,
  Play,
  Settings,
  Shield,
  ShieldAlert,
  Target,
  Timer,
  X,
} from 'lucide-react';
import { ApiError, api, isDemoMode } from './services/api';
import userAvatar from './assets/images/avatar_student_user_1794491250474.jpg';
import { ambientAudio } from './services/audioEngine';
import type { SoundTrackId } from './services/audioEngine';
import type {
  AppSettings,
  ModuleId,
  NotificationToast,
  SessionKind,
  WorkspaceSnapshot,
  WindowsApplicationTarget,
  WindowsCompanionStatus,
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
import { AuthView } from './components/AuthView';
import { FullFocusMode } from './components/FullFocusMode';
import { AppControlView } from './components/AppControlView';
import {
  addLocalAudioFiles,
  getLocalAudioBlob,
  loadLocalMusicLibrary,
  removeLocalAudioTrack,
  removeLocalMusicPlaylist,
  saveLocalMusicPlaylist,
} from './services/localMusicLibrary';
import type { LocalAudioTrack, LocalMusicPlaylist } from './services/localMusicLibrary';
import type { RepeatMode } from './components/LocalMusicPlayer';

const USER_AVATAR = userAvatar;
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
      { id: 'app-control', label: 'App Restrictions', icon: ShieldAlert },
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
  'app-control': 'Selective App Restrictions',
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

const EMPTY_WINDOWS_STATUS: WindowsCompanionStatus = {
  available: false,
  elevated: false,
  activeSessions: [],
  notificationSuppression: 'unsupported',
  limitation: 'The optional Windows companion is not connected.',
};

export function App() {
  const [snapshot, setSnapshot] = useState<WorkspaceSnapshot | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [authenticated, setAuthenticated] = useState<boolean>(false);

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
  const [localAudioUrl, setLocalAudioUrl] = useState<string | null>(null);
  const [localAudioPlaying, setLocalAudioPlaying] = useState<boolean>(false);
  const [localAudioError, setLocalAudioError] = useState<string | null>(null);
  const [localTracks, setLocalTracks] = useState<LocalAudioTrack[]>([]);
  const [musicPlaylists, setMusicPlaylists] = useState<LocalMusicPlaylist[]>([]);
  const [activePlaylistId, setActivePlaylistId] = useState<string>('');
  const [currentTrackId, setCurrentTrackId] = useState<string | null>(null);
  const [localAudioCurrentTime, setLocalAudioCurrentTime] = useState<number>(0);
  const [localAudioDuration, setLocalAudioDuration] = useState<number>(0);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('off');
  const localAudioRef = useRef<HTMLAudioElement | null>(null);
  const [fullFocusOpen, setFullFocusOpen] = useState<boolean>(false);
  const [focusCompleted, setFocusCompleted] = useState<boolean>(false);
  const focusCompleteTimeoutRef = useRef<number | null>(null);
  const activeRestrictionSessionRef = useRef<string | null>(null);
  const focusStartInFlightRef = useRef<boolean>(false);
  const windowsReconciliationDoneRef = useRef<boolean>(false);
  const [focusStartBusy, setFocusStartBusy] = useState<boolean>(false);
  const [windowsCompanionStatus, setWindowsCompanionStatus] =
    useState<WindowsCompanionStatus>(EMPTY_WINDOWS_STATUS);
  const [installedWindowsApplications, setInstalledWindowsApplications] = useState<
    WindowsApplicationTarget[]
  >([]);
  const [windowsCompanionBusy, setWindowsCompanionBusy] = useState<boolean>(false);
  const [windowsCompanionError, setWindowsCompanionError] = useState<string | null>(null);
  const [pendingFocusStart, setPendingFocusStart] = useState<{
    taskId: number | null;
    quickStart: boolean;
  } | null>(null);
  const currentLocalTrack = localTracks.find((track) => track.id === currentTrackId) ?? null;
  const localAudioName = currentLocalTrack?.name ?? null;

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
  const muteFocusAlertsRef = useRef<boolean>(false);

  const stopAllAudio = useCallback(() => {
    ambientAudio.stop();
    localAudioRef.current?.pause();
    setAudioPlaying(false);
    setLocalAudioPlaying(false);
  }, []);

  useEffect(() => {
    muteFocusAlertsRef.current =
      deepFocusActive || (timer.running && timer.mode === 'focus');
  }, [deepFocusActive, timer.mode, timer.running]);

  const pushNotification = useCallback(
    (
      title: string,
      message: string,
      category: NotificationToast['category'] = 'wellness'
    ) => {
      if (
        muteFocusAlertsRef.current ||
        settingsRef.current?.notificationsEnabled === false
      ) {
        return;
      }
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

  useEffect(() => {
    const player = localAudioRef.current;
    if (!player) return;
    player.volume = audioVolume / 100;
    if (!localAudioUrl || !localAudioPlaying) {
      player.pause();
      return;
    }
    void player.play().catch(() => {
      setLocalAudioPlaying(false);
      setLocalAudioError('This audio file could not be played by your browser.');
    });
  }, [localAudioUrl, localAudioPlaying, audioVolume]);

  useEffect(
    () => () => {
      if (focusCompleteTimeoutRef.current !== null) {
        window.clearTimeout(focusCompleteTimeoutRef.current);
      }
    },
    []
  );

  useEffect(() => {
    if (!authenticated) return;
    let active = true;
    void loadLocalMusicLibrary()
      .then(({ tracks, playlists }) => {
        if (!active) return;
        setLocalTracks(tracks);
        setMusicPlaylists(playlists);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setLocalAudioError(
          error instanceof Error ? error.message : 'Could not load local music library.'
        );
      });
    return () => {
      active = false;
    };
  }, [authenticated]);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    setLocalAudioUrl(null);
    if (!currentTrackId) return;

    void getLocalAudioBlob(currentTrackId)
      .then((blob) => {
        if (!active) return;
        if (!blob) throw new Error('This audio file is missing from local browser storage.');
        objectUrl = URL.createObjectURL(blob);
        setLocalAudioUrl(objectUrl);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setLocalAudioPlaying(false);
        setLocalAudioError(error instanceof Error ? error.message : 'Could not load this audio file.');
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [currentTrackId]);

  // Bootstrap workspace data from SQLite
  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const workspace = await api.bootstrap();
      const data: WorkspaceSnapshot = {
        ...workspace,
        settings: {
          ...workspace.settings,
          autoStartMusic: workspace.settings.autoStartMusic ?? false,
          shuffleMusic: workspace.settings.shuffleMusic ?? false,
          selectedWindowsApps: workspace.settings.selectedWindowsApps ?? [],
        },
      };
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

      if (data.settings.notificationsEnabled && data.settings.deadlineReminders) {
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
      if (err instanceof ApiError && err.status === 401) {
        setSnapshot(null);
        setAuthenticated(false);
        setLoadError(null);
      } else {
        setLoadError(err instanceof Error ? err.message : 'Failed to load Focus Flow workspace.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void api
      .authMe()
      .then(async (account) => {
        if (!active) return;
        if (!account) {
          setAuthenticated(false);
          setLoading(false);
          return;
        }
        setAuthenticated(true);
        await loadWorkspace();
      })
      .catch((err: unknown) => {
        if (!active) return;
        setLoadError(err instanceof Error ? err.message : 'Unable to verify your login.');
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadWorkspace]);

  const handleAuthenticated = () => {
    setLoadError(null);
    setAuthenticated(true);
    void loadWorkspace();
  };

  const handleLogout = async () => {
    try {
      if (!(await restoreCurrentRestrictions())) return;
      await api.logout();
      ambientAudio.stop();
      setAudioPlaying(false);
      setLocalAudioPlaying(false);
      setSnapshot(null);
      setAuthenticated(false);
      setNotifications([]);
      setActiveToast(null);
      setDeepFocusActive(false);
      setDeepFocusTargetEpoch(null);
      setDeepFocusRemainingMs(45 * 60 * 1000);
      setTimer({
        mode: 'focus',
        running: false,
        remainingMs: 25 * 60 * 1000,
        totalDurationMs: 25 * 60 * 1000,
        targetEndEpochMs: null,
        startedAtIso: null,
        completedFocusCountToday: 0,
        linkedTaskId: null,
      });
      localStorage.removeItem(TIMER_STORAGE_KEY);
      setLoading(false);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Could not log out.');
    }
  };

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

  const restoreCurrentRestrictions = useCallback(async () => {
    const sessionId = activeRestrictionSessionRef.current;
    if (!sessionId) return true;
    try {
      await api.restoreWindowsRestrictions(sessionId);
      activeRestrictionSessionRef.current = null;
      setWindowsCompanionError(null);
      try {
        setWindowsCompanionStatus(await api.windowsCompanionStatus());
      } catch (error) {
        console.error('Temporary restrictions were restored, but status refresh failed.', error);
        setWindowsCompanionError(
          error instanceof Error
            ? `Temporary restrictions were restored, but status could not refresh: ${error.message}`
            : 'Temporary restrictions were restored, but status could not refresh.'
        );
      }
      return true;
    } catch (error) {
      console.error('Could not restore the temporary Windows Firewall restrictions.', error);
      setWindowsCompanionError(
        error instanceof Error
          ? `Could not restore temporary restrictions: ${error.message}`
          : 'Could not restore temporary Windows restrictions. Automatic recovery remains scheduled.'
      );
      return false;
    }
  }, []);

  useEffect(() => {
    if (!authenticated) {
      windowsReconciliationDoneRef.current = false;
      return;
    }
    if (!snapshot || windowsReconciliationDoneRef.current) return;
    windowsReconciliationDoneRef.current = true;
    let active = true;
    void (async () => {
      try {
        const status = await api.windowsCompanionStatus();
        if (!active) return;
        setWindowsCompanionStatus(status);
        const isRunningFocus = timer.running && timer.mode === 'focus';
        const selectedIds = snapshot.settings.selectedWindowsApps
          .map((application) => application.id.toLowerCase())
          .sort();
        const matchingSession = status.activeSessions.find((session) => {
          const sessionIds = session.applications
            .map((application) => application.id.toLowerCase())
            .sort();
          return (
            selectedIds.length > 0 &&
            selectedIds.length === sessionIds.length &&
            selectedIds.every((id, index) => id === sessionIds[index])
          );
        });
        let restoredMatchingSession = false;
        if (matchingSession && isRunningFocus) {
          activeRestrictionSessionRef.current = matchingSession.sessionId;
        } else if (matchingSession) {
          try {
            await api.restoreWindowsRestrictions(matchingSession.sessionId);
            restoredMatchingSession = true;
          } catch (error) {
            console.error('Could not restore the matching paused Windows restriction session.', error);
            setWindowsCompanionError(
              error instanceof Error
                ? `A previous temporary restriction could not be restored: ${error.message}`
                : 'A previous temporary restriction could not be restored.'
            );
          }
        }
        if (restoredMatchingSession) {
          const refreshedStatus = await api.windowsCompanionStatus();
          if (active) setWindowsCompanionStatus(refreshedStatus);
        }
        if (isRunningFocus && selectedIds.length > 0 && !matchingSession) {
          const remainingMs = timer.targetEndEpochMs
            ? Math.max(0, timer.targetEndEpochMs - Date.now())
            : timer.remainingMs;
          setTimer((current) => ({
            ...current,
            running: false,
            remainingMs,
            targetEndEpochMs: null,
          }));
          setWindowsCompanionError(
            'The focus timer was paused after recovery because its selected Windows restrictions were not active. Review the companion status, then resume to reapply them.'
          );
        }
      } catch (error) {
        if (!active) return;
        console.error('Could not inspect Windows companion recovery status.', error);
        setWindowsCompanionError(
          'Could not load Windows companion status. Restart npm start to load the updated server integration.'
        );
      }
    })();
    return () => {
      active = false;
    };
  }, [authenticated, snapshot]);

  // Drift-free Pomodoro countdown loop using wall-clock epoch timestamps
  useEffect(() => {
    if (!authenticated || !snapshot || !timer.running || !timer.targetEndEpochMs) return;

    const interval = window.setInterval(() => {
      const now = Date.now();
      const remaining = Math.max(0, (timer.targetEndEpochMs ?? now) - now);

      if (remaining > 0) {
        setTimer((prev) => ({ ...prev, remainingMs: remaining }));
      } else {
        window.clearInterval(interval);
        if (timer.mode === 'focus') void restoreCurrentRestrictions();
        muteFocusAlertsRef.current = false;
        setFocusCompleted(true);
        if (focusCompleteTimeoutRef.current !== null) {
          window.clearTimeout(focusCompleteTimeoutRef.current);
        }
        focusCompleteTimeoutRef.current = window.setTimeout(
          () => setFocusCompleted(false),
          5000
        );
        const cfg = settingsRef.current;
        const plannedMins = Math.max(1, Math.round(timer.totalDurationMs / 60000));

        if (cfg?.notificationsEnabled !== false) {
          ambientAudio.playCompletionChime();
        }
        if (timer.mode === 'focus' && cfg?.autoPauseMusic) {
          stopAllAudio();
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
          .catch((error: unknown) => {
            console.error('Failed to save the completed Pomodoro session.', error);
            pushNotification(
              'Session Could Not Be Saved',
              error instanceof Error ? error.message : 'The completed session could not be saved.',
              'session'
            );
          });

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

        const autoStart =
          Boolean(cfg?.autoTransition) &&
          !(nextMode === 'focus' && Boolean(cfg?.selectedWindowsApps.length));
        const nextTotalMs = nextMins * 60 * 1000;

        if (timer.mode !== 'focus' || cfg?.breakReminders) {
          pushNotification(
            timer.mode === 'focus' ? 'Focus Session Complete' : 'Break Finished',
            timer.mode === 'focus'
              ? `Logged ${plannedMins}m. Take a ${nextMode.replace('_', ' ')} (${nextMins}m) break.`
              : 'Break finished. Ready for your next focused study sprint.',
            'session'
          );
        }
        muteFocusAlertsRef.current = autoStart && nextMode === 'focus';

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
  }, [authenticated, snapshot, timer, pushNotification, stopAllAudio, restoreCurrentRestrictions]);

  // Strict Deep Focus countdown loop
  useEffect(() => {
    if (!authenticated || !snapshot || !deepFocusActive || !deepFocusTargetEpoch) return;

    const interval = window.setInterval(() => {
      const left = Math.max(0, deepFocusTargetEpoch - Date.now());
      setDeepFocusRemainingMs(left);

      if (left === 0) {
        window.clearInterval(interval);
        muteFocusAlertsRef.current = false;
        setFocusCompleted(true);
        if (focusCompleteTimeoutRef.current !== null) {
          window.clearTimeout(focusCompleteTimeoutRef.current);
        }
        focusCompleteTimeoutRef.current = window.setTimeout(
          () => setFocusCompleted(false),
          5000
        );
        setDeepFocusActive(false);
        setDeepFocusTargetEpoch(null);
        const cfg = settingsRef.current;
        if (cfg?.notificationsEnabled !== false) {
          ambientAudio.playCompletionChime();
        }
        if (cfg?.autoPauseMusic) {
          stopAllAudio();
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
          })
          .catch((error: unknown) => {
            console.error('Failed to save the completed Deep Focus session.', error);
            pushNotification(
              'Session Could Not Be Saved',
              error instanceof Error ? error.message : 'The completed session could not be saved.',
              'session'
            );
          });
      }
    }, 250);

    return () => window.clearInterval(interval);
  }, [
    authenticated,
    snapshot,
    deepFocusActive,
    deepFocusTargetEpoch,
    deepFocusTotalMs,
    deepFocusStartedIso,
    pushNotification,
    stopAllAudio,
  ]);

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
    void restoreCurrentRestrictions();
    muteFocusAlertsRef.current = false;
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
    muteFocusAlertsRef.current = timer.mode === 'focus';
    if (timer.mode === 'focus') setActiveToast(null);
    setFocusCompleted(false);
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
    void restoreCurrentRestrictions();
    muteFocusAlertsRef.current = false;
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
    void restoreCurrentRestrictions();
    muteFocusAlertsRef.current = false;
    setFocusCompleted(false);
    setTimer((prev) => ({
      ...prev,
      running: false,
      remainingMs: prev.totalDurationMs,
      targetEndEpochMs: null,
      startedAtIso: null,
    }));
  };

  const quickStartFocusWithTask = (taskId?: number | null) => {
    requestFocusStart(taskId ?? null, true);
  };

  const chooseLocalAudioFiles = async (files: File[]) => {
    const supportedFiles = files.filter(
      (file) =>
        file.type.startsWith('audio/') || /\.(mp3|m4a|wav|ogg|aac|flac)$/i.test(file.name)
    );
    if (supportedFiles.length === 0) {
      setLocalAudioError('Choose MP3, WAV, M4A, OGG, AAC, or FLAC audio files.');
      return;
    }
    try {
      const addedTracks = await addLocalAudioFiles(supportedFiles);
      setLocalTracks((current) => [...current, ...addedTracks]);
      setLocalAudioError(
        supportedFiles.length < files.length
          ? 'Some selected files were skipped because they are not supported audio.'
          : null
      );
    } catch (error) {
      setLocalAudioError(
        error instanceof Error
          ? `Could not save local audio: ${error.message}`
          : 'Could not save local audio in this browser.'
      );
    }
  };

  const selectLocalTrack = (trackId: string) => {
    if (!localTracks.some((track) => track.id === trackId)) return;
    ambientAudio.stop();
    setActiveTrack(null);
    setAudioPlaying(false);
    setLocalAudioError(null);
    setLocalAudioCurrentTime(0);
    setLocalAudioDuration(0);
    setLocalAudioPlaying(false);
    setCurrentTrackId(trackId);
  };

  const playLocalTrack = (trackId: string) => {
    selectLocalTrack(trackId);
    setLocalAudioPlaying(true);
  };

  const toggleLocalPlayback = () => {
    if (!currentTrackId) {
      setLocalAudioError('Choose a song from your local library first.');
      return;
    }
    if (!localAudioPlaying) {
      ambientAudio.stop();
      setActiveTrack(null);
      setAudioPlaying(false);
      setLocalAudioError(null);
    }
    setLocalAudioPlaying((playing) => !playing);
  };

  const advanceLocalTrack = (direction: 1 | -1, ended = false) => {
    const activePlaylist = musicPlaylists.find((playlist) => playlist.id === activePlaylistId);
    const orderedTracks = (activePlaylist
      ? activePlaylist.trackIds.map((id) => localTracks.find((track) => track.id === id))
      : localTracks
    ).filter((track): track is LocalAudioTrack => Boolean(track));
    if (orderedTracks.length === 0) return;

    const currentIndex = orderedTracks.findIndex((track) => track.id === currentTrackId);
    if (repeatMode === 'one' && ended) {
      if (localAudioRef.current) localAudioRef.current.currentTime = 0;
      setLocalAudioPlaying(true);
      return;
    }

    let nextIndex: number;
    if (snapshot?.settings.shuffleMusic && orderedTracks.length > 1) {
      const candidates = orderedTracks
        .map((_, index) => index)
        .filter((index) => index !== currentIndex);
      nextIndex = candidates[Math.floor(Math.random() * candidates.length)];
    } else {
      nextIndex = currentIndex + direction;
    }
    if (nextIndex < 0 || nextIndex >= orderedTracks.length) {
      if (repeatMode === 'all') {
        nextIndex = (nextIndex + orderedTracks.length) % orderedTracks.length;
      } else if (ended) {
        setLocalAudioPlaying(false);
        setLocalAudioCurrentTime(0);
        return;
      } else {
        nextIndex = (nextIndex + orderedTracks.length) % orderedTracks.length;
      }
    }
    if (ended) {
      playLocalTrack(orderedTracks[nextIndex].id);
    } else {
      selectLocalTrack(orderedTracks[nextIndex].id);
    }
  };

  const createMusicPlaylist = async (name: string) => {
    const playlist: LocalMusicPlaylist = {
      id: crypto.randomUUID(),
      name,
      trackIds: [],
      updatedAt: new Date().toISOString(),
    };
    try {
      await saveLocalMusicPlaylist(playlist);
      setMusicPlaylists((current) => [...current, playlist]);
      setActivePlaylistId(playlist.id);
    } catch (error) {
      setLocalAudioError(
        error instanceof Error ? `Could not create playlist: ${error.message}` : 'Could not create playlist.'
      );
    }
  };

  const updateMusicPlaylist = async (id: string, patch: Partial<LocalMusicPlaylist>) => {
    const playlist = musicPlaylists.find((item) => item.id === id);
    if (!playlist) return;
    const updated = { ...playlist, ...patch, updatedAt: new Date().toISOString() };
    try {
      await saveLocalMusicPlaylist(updated);
      setMusicPlaylists((current) => current.map((item) => (item.id === id ? updated : item)));
    } catch (error) {
      setLocalAudioError(
        error instanceof Error ? `Could not update playlist: ${error.message}` : 'Could not update playlist.'
      );
    }
  };

  const deleteMusicPlaylist = async (id: string) => {
    try {
      await removeLocalMusicPlaylist(id);
      setMusicPlaylists((current) => current.filter((playlist) => playlist.id !== id));
      if (activePlaylistId === id) setActivePlaylistId('');
    } catch (error) {
      setLocalAudioError(
        error instanceof Error ? `Could not delete playlist: ${error.message}` : 'Could not delete playlist.'
      );
    }
  };

  const addTrackToPlaylist = (playlistId: string, trackId: string) => {
    const playlist = musicPlaylists.find((item) => item.id === playlistId);
    if (!playlist || playlist.trackIds.includes(trackId)) return;
    void updateMusicPlaylist(playlistId, { trackIds: [...playlist.trackIds, trackId] });
  };

  const deleteLocalTrack = async (trackId: string) => {
    try {
      await removeLocalAudioTrack(trackId);
      setLocalTracks((current) => current.filter((track) => track.id !== trackId));
      setMusicPlaylists((current) =>
        current.map((playlist) => ({
          ...playlist,
          trackIds: playlist.trackIds.filter((id) => id !== trackId),
        }))
      );
      if (currentTrackId === trackId) {
        localAudioRef.current?.pause();
        setCurrentTrackId(null);
        setLocalAudioPlaying(false);
        setLocalAudioCurrentTime(0);
        setLocalAudioDuration(0);
      }
    } catch (error) {
      setLocalAudioError(
        error instanceof Error ? `Could not remove track: ${error.message}` : 'Could not remove track.'
      );
    }
  };

  const enterFullFocus = () => {
    setActiveModule('pomodoro');
    setFullFocusOpen(true);
    if (document.fullscreenElement === null && document.documentElement.requestFullscreen) {
      void document.documentElement.requestFullscreen().catch((error: unknown) => {
        console.warn('Browser full-screen permission was not granted; using the in-app focus view.', error);
      });
    }
  };

  const exitFullFocus = useCallback(() => {
    setFullFocusOpen(false);
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch((error: unknown) => {
        console.error('Could not exit browser full screen:', error);
      });
    }
  }, []);

  const handleUpdateSettings = async (patch: Partial<AppSettings>) => {
    const updated = await api.updateSettings(patch);
    setSnapshot(updated);
  };

  const refreshWindowsCompanion = async () => {
    setWindowsCompanionBusy(true);
    setWindowsCompanionError(null);
    try {
      const [status, applicationResult] = await Promise.all([
        api.windowsCompanionStatus(),
        api.listWindowsApplications(),
      ]);
      setWindowsCompanionStatus(status);
      setInstalledWindowsApplications(applicationResult.applications);
    } catch (error) {
      setWindowsCompanionError(
        error instanceof Error ? error.message : 'Could not refresh the Windows companion.'
      );
    } finally {
      setWindowsCompanionBusy(false);
    }
  };

  const restoreWindowsSession = async (sessionId: string) => {
    setWindowsCompanionBusy(true);
    setWindowsCompanionError(null);
    try {
      await api.restoreWindowsRestrictions(sessionId);
      if (activeRestrictionSessionRef.current === sessionId) {
        activeRestrictionSessionRef.current = null;
        pausePomodoro();
      }
      try {
        setWindowsCompanionStatus(await api.windowsCompanionStatus());
      } catch (error) {
        console.error('Restrictions were restored, but the companion status refresh failed.', error);
        setWindowsCompanionError(
          error instanceof Error
            ? `Restrictions were restored, but status could not refresh: ${error.message}`
            : 'Restrictions were restored, but status could not refresh.'
        );
      }
    } catch (error) {
      setWindowsCompanionError(
        error instanceof Error
          ? error.message
          : 'Could not restore the selected Windows restriction session.'
      );
    } finally {
      setWindowsCompanionBusy(false);
    }
  };

  const connectWindowsCompanion = async () => {
    setWindowsCompanionBusy(true);
    setWindowsCompanionError(null);
    try {
      const status = await api.startWindowsCompanion();
      setWindowsCompanionStatus(status);
      const applicationResult = await api.listWindowsApplications();
      setInstalledWindowsApplications(applicationResult.applications);
    } catch (error) {
      setWindowsCompanionError(
        error instanceof Error
          ? error.message
          : 'Windows companion could not start. No application restrictions were activated.'
      );
    } finally {
      setWindowsCompanionBusy(false);
    }
  };

  const saveWindowsApplicationSelection = async (
    applications: WindowsApplicationTarget[]
  ) => {
    setWindowsCompanionBusy(true);
    setWindowsCompanionError(null);
    try {
      const updated = await api.updateSettings({ selectedWindowsApps: applications });
      setSnapshot(updated);
    } catch (error) {
      setWindowsCompanionError(
        error instanceof Error ? error.message : 'Could not save the selected applications.'
      );
    } finally {
      setWindowsCompanionBusy(false);
    }
  };

  const activateFocusStart = async (
    taskId: number | null = null,
    quickStart = false
  ): Promise<boolean> => {
    if (!snapshot || focusStartInFlightRef.current) return false;
    focusStartInFlightRef.current = true;
    setFocusStartBusy(true);
    if (
      (quickStart || activeRestrictionSessionRef.current) &&
      !(await restoreCurrentRestrictions())
    ) {
      focusStartInFlightRef.current = false;
      setFocusStartBusy(false);
      return false;
    }

    const mode = quickStart ? 'focus' : timer.mode;
    const durationMs = quickStart
      ? snapshot.settings.focusMinutes * 60 * 1000
      : timer.remainingMs > 0
        ? timer.remainingMs
        : timer.totalDurationMs;
    const selectedApplications = snapshot.settings.selectedWindowsApps;

    if (mode === 'focus' && selectedApplications.length > 0) {
      if (selectedApplications.some((application) => !application.supported)) {
        setWindowsCompanionError(
          'One or more selected applications are unsupported. Update the selection before starting.'
        );
        focusStartInFlightRef.current = false;
        setFocusStartBusy(false);
        return false;
      }
      if (!windowsCompanionStatus.available || !windowsCompanionStatus.elevated) {
        setWindowsCompanionError(
          'Selected app restrictions are not ready. Connect the Windows companion and approve its Administrator permission first.'
        );
        focusStartInFlightRef.current = false;
        setFocusStartBusy(false);
        return false;
      }
      try {
        const result = await api.startWindowsRestrictions({
          applications: selectedApplications,
          durationSeconds: Math.max(1, Math.ceil(durationMs / 1000)),
        });
        if (!result.active || result.activeRuleCount < 1) {
          throw new Error('Windows did not confirm that any Firewall rules became active.');
        }
        activeRestrictionSessionRef.current = result.sessionId;
        setWindowsCompanionError(null);
        setWindowsCompanionStatus((current) => ({
          ...current,
          available: true,
          elevated: true,
          activeSessions: [
            ...current.activeSessions.filter((session) => session.sessionId !== result.sessionId),
            {
              sessionId: result.sessionId,
              expiresAt: result.expiresAt,
              activeRuleCount: result.activeRuleCount,
              applications: result.applications,
            },
          ],
          notificationSuppression: result.notificationSuppression,
          limitation: result.limitation,
        }));
      } catch (error) {
        setWindowsCompanionError(
          error instanceof Error
            ? `Restrictions were not activated; the focus timer was not started. ${error.message}`
            : 'Restrictions could not be activated; the focus timer was not started.'
        );
        focusStartInFlightRef.current = false;
        setFocusStartBusy(false);
        return false;
      }
    }

    if (quickStart) {
      muteFocusAlertsRef.current = true;
      setActiveToast(null);
      setFocusCompleted(false);
      setTimer((previous) => ({
        ...previous,
        mode: 'focus',
        running: true,
        remainingMs: durationMs,
        totalDurationMs: durationMs,
        targetEndEpochMs: Date.now() + durationMs,
        startedAtIso: new Date().toISOString(),
        linkedTaskId: taskId,
      }));
      setActiveModule('pomodoro');
    } else {
      startPomodoro();
    }

    if (
      mode === 'focus' &&
      snapshot.settings.autoStartMusic &&
      currentTrackId &&
      !localAudioPlaying
    ) {
      playLocalTrack(currentTrackId);
    }
    focusStartInFlightRef.current = false;
    setFocusStartBusy(false);
    return true;
  };

  const requestFocusStart = (taskId: number | null = null, quickStart = false) => {
    if (!snapshot) return;
    if (snapshot.settings.selectedWindowsApps.length > 0) {
      setPendingFocusStart({ taskId, quickStart });
      return;
    }
    void activateFocusStart(taskId, quickStart);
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

  if (!authenticated) {
    return <AuthView onAuthenticated={handleAuthenticated} />;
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
      <audio
        ref={localAudioRef}
        src={localAudioUrl ?? undefined}
        onLoadedMetadata={(event) => {
          setLocalAudioDuration(event.currentTarget.duration || 0);
          setLocalAudioCurrentTime(event.currentTarget.currentTime);
        }}
        onTimeUpdate={(event) => setLocalAudioCurrentTime(event.currentTarget.currentTime)}
        onDurationChange={(event) => setLocalAudioDuration(event.currentTarget.duration || 0)}
        onEnded={() => advanceLocalTrack(1, true)}
        onError={() => {
          setLocalAudioPlaying(false);
          setLocalAudioError('This audio file could not be loaded. Try another local audio file.');
        }}
        className="hidden"
      />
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
              {snapshot.user.name
                .split(/\s+/)
                .slice(0, 2)
                .map((part) => part[0]?.toUpperCase())
                .join('')}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
              {snapshot.user.name}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {snapshot.user.email}
            </p>
          </div>
          {!isDemoMode && (
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-slate-800 dark:hover:text-rose-400"
              aria-label="Log out"
              title="Log out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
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
              windowsStatus={windowsCompanionStatus}
              selectedApplications={snapshot.settings.selectedWindowsApps}
              onNavigate={handleNavigate}
              onQuickStartFocus={quickStartFocusWithTask}
              onStartFullFocus={enterFullFocus}
              onOpenMusic={() => setActiveModule('music')}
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
              onStart={() =>
                timer.mode === 'focus' ? requestFocusStart() : startPomodoro()
              }
              onPause={pausePomodoro}
              onReset={resetPomodoro}
              onLinkTask={(taskId) => setTimer((prev) => ({ ...prev, linkedTaskId: taskId }))}
              onApplyCustomMinutes={(mins) => {
                void restoreCurrentRestrictions().then((restored) => {
                  if (!restored) return;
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
                });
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
              audioPlaying={audioPlaying || localAudioPlaying}
              localAudioName={localAudioName}
              onStartDeepFocus={(mins, track) => {
                const ms = mins * 60 * 1000;
                setDeepFocusTotalMs(ms);
                setDeepFocusRemainingMs(ms);
                setDeepFocusStartedIso(new Date().toISOString());
                setDeepFocusTargetEpoch(Date.now() + ms);
                setDeepFocusActive(true);
                muteFocusAlertsRef.current = true;
                setActiveToast(null);
                void handleUpdateSettings({ blockerActive: true });
                if (track === 'local') {
                  ambientAudio.stop();
                  setActiveTrack(null);
                  setAudioPlaying(false);
                  setLocalAudioError(null);
                  setLocalAudioPlaying(true);
                } else if (track) {
                  localAudioRef.current?.pause();
                  setLocalAudioPlaying(false);
                  ambientAudio.play(track);
                  setActiveTrack(track);
                  setAudioPlaying(true);
                } else {
                  stopAllAudio();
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
                muteFocusAlertsRef.current = false;
                stopAllAudio();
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

          {activeModule === 'app-control' && (
            <AppControlView
              settings={snapshot.settings}
              companionStatus={windowsCompanionStatus}
              installedApplications={installedWindowsApplications}
              busy={windowsCompanionBusy}
              locked={timer.running && timer.mode === 'focus'}
              error={windowsCompanionError}
              onConnectCompanion={() => void connectWindowsCompanion()}
              onRefresh={() => void refreshWindowsCompanion()}
              onRestoreSession={(sessionId) => void restoreWindowsSession(sessionId)}
              onSaveSelection={(applications) =>
                void saveWindowsApplicationSelection(applications)
              }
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
              playing={audioPlaying || localAudioPlaying}
              volume={audioVolume}
              settings={snapshot.settings}
              localAudioName={localAudioName}
              localAudioPlaying={localAudioPlaying}
              localAudioError={localAudioError}
              localTracks={localTracks}
              playlists={musicPlaylists}
              activePlaylistId={activePlaylistId}
              currentTrackId={currentTrackId}
              currentTime={localAudioCurrentTime}
              duration={localAudioDuration}
              repeatMode={repeatMode}
              onPlayTrack={(track) => {
                localAudioRef.current?.pause();
                setLocalAudioPlaying(false);
                ambientAudio.play(track);
                setActiveTrack(track);
                setAudioPlaying(true);
              }}
              onChooseFiles={(files) => void chooseLocalAudioFiles(files)}
              onSelectLocalTrack={selectLocalTrack}
              onToggleLocalPlayback={toggleLocalPlayback}
              onPreviousTrack={() => advanceLocalTrack(-1)}
              onNextTrack={() => advanceLocalTrack(1)}
              onSeekLocalTrack={(seconds) => {
                if (!localAudioRef.current) return;
                localAudioRef.current.currentTime = seconds;
                setLocalAudioCurrentTime(seconds);
              }}
              onChangeRepeat={() =>
                setRepeatMode((mode) =>
                  mode === 'off' ? 'all' : mode === 'all' ? 'one' : 'off'
                )
              }
              onToggleShuffle={() =>
                void handleUpdateSettings({ shuffleMusic: !snapshot.settings.shuffleMusic })
              }
              onCreatePlaylist={(name) => void createMusicPlaylist(name)}
              onRenamePlaylist={(id, name) =>
                void updateMusicPlaylist(id, { name })
              }
              onDeletePlaylist={(id) => void deleteMusicPlaylist(id)}
              onSelectPlaylist={setActivePlaylistId}
              onAddToPlaylist={addTrackToPlaylist}
              onDeleteLocalTrack={(trackId) => void deleteLocalTrack(trackId)}
              onStopAudio={stopAllAudio}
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
        onStart={() =>
          timer.mode === 'focus' ? requestFocusStart() : startPomodoro()
        }
        onPause={pausePomodoro}
        onExpand={() => {
          setActiveModule('pomodoro');
          setMiniWindowPinned(false);
        }}
        onClose={() => setMiniWindowPinned(false)}
      />

      {pendingFocusStart && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="selected-apps-start-title"
          className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-indigo-500" />
              <div>
                <h2 id="selected-apps-start-title" className="text-lg font-semibold">
                  Confirm focus restrictions
                </h2>
                <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-400">
                  Selected apps can still open, but their executable network traffic will be blocked with temporary Windows Firewall rules. Other executables are not targeted, and individual app notifications are not muted.
                </p>
              </div>
            </div>
            <ul className="mt-4 flex flex-wrap gap-2">
              {snapshot.settings.selectedWindowsApps.map((application) => (
                <li
                  key={application.id}
                  className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-200"
                >
                  {application.name}
                </li>
              ))}
            </ul>
            <p className={`mt-4 text-xs ${windowsCompanionStatus.available && windowsCompanionStatus.elevated ? 'text-emerald-600 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300'}`}>
              {windowsCompanionStatus.available && windowsCompanionStatus.elevated
                ? 'Windows Administrator permission is available. The timer starts only after Windows confirms the rules.'
                : 'Connect the Windows companion and approve its Administrator permission before starting this focus session.'}
            </p>
            {windowsCompanionError && (
              <p role="alert" className="mt-3 rounded-lg bg-rose-50 p-3 text-xs text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                {windowsCompanionError}
              </p>
            )}
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              {!(windowsCompanionStatus.available && windowsCompanionStatus.elevated) && (
                <button
                  type="button"
                  disabled={windowsCompanionBusy}
                  onClick={() => void connectWindowsCompanion()}
                  className="rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-medium hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                  Connect companion
                </button>
              )}
              <button
                type="button"
                onClick={() => setPendingFocusStart(null)}
                className="rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={focusStartBusy || windowsCompanionBusy || !windowsCompanionStatus.available || !windowsCompanionStatus.elevated}
                onClick={() => {
                  const pending = pendingFocusStart;
                  void activateFocusStart(pending.taskId, pending.quickStart).then((started) => {
                    if (started) setPendingFocusStart(null);
                  });
                }}
                className="rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {focusStartBusy ? 'Applying restrictions…' : 'Confirm and start'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Non-Blocking Floating Toast Notification */}
      {windowsCompanionError && (
        <div
          role="alert"
          className="fixed bottom-5 left-5 z-[90] flex max-w-lg items-start gap-3 rounded-xl border border-rose-200 bg-white p-4 text-xs text-rose-800 shadow-xl dark:border-rose-900 dark:bg-slate-900 dark:text-rose-200"
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <p className="flex-1 leading-relaxed">{windowsCompanionError}</p>
          <button
            type="button"
            onClick={() => setWindowsCompanionError(null)}
            aria-label="Dismiss Windows companion error"
            className="text-rose-500 hover:text-rose-700 dark:hover:text-rose-300"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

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

      {fullFocusOpen && (
        <FullFocusMode
          timer={timer}
          settings={snapshot.settings}
          completed={focusCompleted}
          musicTitle={localAudioName ?? activeTrack}
          musicPlaying={localAudioPlaying || audioPlaying}
          selectedApplications={snapshot.settings.selectedWindowsApps}
          companionStatus={windowsCompanionStatus}
          companionBusy={windowsCompanionBusy}
          starting={focusStartBusy}
          restrictionError={windowsCompanionError}
          onClose={exitFullFocus}
          onSelectMode={selectPomodoroMode}
          onStart={() => activateFocusStart()}
          onPause={pausePomodoro}
          onReset={resetPomodoro}
          onConnectCompanion={() => void connectWindowsCompanion()}
          onOpenMusic={() => {
            setActiveModule('music');
            exitFullFocus();
          }}
        />
      )}
    </div>
  );
}

export default App;
