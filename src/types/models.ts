export type PriorityLevel = 'Low' | 'Medium' | 'High';

export type ModuleId =
  | 'dashboard'
  | 'pomodoro'
  | 'deep-focus'
  | 'app-control'
  | 'tasks'
  | 'calendar'
  | 'habits-goals'
  | 'assistant'
  | 'music'
  | 'notes'
  | 'analytics'
  | 'javafx-guide'
  | 'settings';

export interface UserProfile {
  id: number;
  name: string;
  email: string;
  university: string;
  program: string;
  createdAt: string;
}

export interface TaskItem {
  id: number;
  title: string;
  description: string;
  priority: PriorityLevel;
  category: string;
  deadline: string;
  completed: boolean;
  completedAt: string | null;
  linkedSessions: number;
  createdAt: string;
}

export type SessionKind = 'focus' | 'short_break' | 'long_break' | 'deep_focus';
export type SessionStatus = 'completed' | 'interrupted';

export interface FocusSessionRecord {
  id: number;
  taskId: number | null;
  sessionType: SessionKind;
  plannedMinutes: number;
  actualMinutes: number;
  status: SessionStatus;
  startedAt: string;
  endedAt: string;
  notes: string;
}

export interface AppSettings {
  theme: 'dark' | 'light';
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  sessionsBeforeLongBreak: number;
  autoTransition: boolean;
  notificationsEnabled: boolean;
  breakReminders: boolean;
  deadlineReminders: boolean;
  autoPauseMusic: boolean;
  defaultVolume: number;
  autoStartMusic: boolean;
  shuffleMusic: boolean;
  selectedWindowsApps: WindowsApplicationTarget[];
  activeBlockerProfile: 'Study Mode' | 'Exam Mode' | 'Work Mode' | 'Custom Mode';
  blockerActive: boolean;
  language: 'en' | 'bn';
}

export interface WindowsApplicationTarget {
  id: string;
  name: string;
  path: string;
  supported: boolean;
}

export interface WindowsCompanionStatus {
  available: boolean;
  elevated: boolean;
  activeSessions: Array<{
    sessionId: string;
    expiresAt: string;
    activeRuleCount: number;
    applications: WindowsApplicationTarget[];
  }>;
  notificationSuppression: 'unsupported';
  limitation: string;
}

export interface HabitItem {
  id: number;
  title: string;
  category: string;
  targetDaysPerWeek: number;
  streak: number;
  completedDates: string[];
  createdAt: string;
}

export interface StudyGoal {
  id: number;
  title: string;
  period: 'Daily' | 'Weekly' | 'Monthly';
  targetHours: number;
  loggedHours: number;
  deadline: string;
  completed: boolean;
  createdAt: string;
}

export interface NoteEntry {
  id: number;
  title: string;
  content: string;
  entryType: 'note' | 'journal';
  mood: string;
  tags: string;
  updatedAt: string;
  createdAt: string;
}

export interface AchievementItem {
  id: number;
  code: string;
  title: string;
  description: string;
  thresholdType: 'sessions' | 'tasks' | 'streak' | 'focus_hours';
  thresholdValue: number;
  unlocked: boolean;
  unlockedAt: string | null;
}

export interface BlockedWebsite {
  id: number;
  domain: string;
  category: string;
  profiles: string[];
  enabled: boolean;
  createdAt: string;
}

export interface DailyStat {
  date: string;
  focusMinutes: number;
  completedTasks: number;
  pomodoroCount: number;
  interruptedSessions: number;
  productivityScore: number;
}

export interface NotificationToast {
  id: string;
  title: string;
  message: string;
  category: 'session' | 'task' | 'habit' | 'goal' | 'wellness';
  timestamp: string;
  read: boolean;
}

export interface WorkspaceSnapshot {
  user: UserProfile;
  settings: AppSettings;
  tasks: TaskItem[];
  sessions: FocusSessionRecord[];
  habits: HabitItem[];
  goals: StudyGoal[];
  notes: NoteEntry[];
  achievements: AchievementItem[];
  blockedWebsites: BlockedWebsite[];
  dailyStatistics: DailyStat[];
}
