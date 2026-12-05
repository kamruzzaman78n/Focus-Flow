import type {
  AppSettings,
  PriorityLevel,
  SessionKind,
  SessionStatus,
  WindowsApplicationTarget,
  WindowsCompanionStatus,
  WorkspaceSnapshot,
} from '../types/models';

export interface AuthenticatedUser {
  name: string;
  email: string;
}

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '');
const SESSION_TOKEN_KEY = 'focusflow_session_token';
export const isDemoMode = import.meta.env.PROD && !API_BASE_URL;
const DEMO_WORKSPACE_KEY = 'focusflow_demo_workspace_v1';

function createDemoWorkspace(): WorkspaceSnapshot {
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const dateOffset = (offset: number) => {
    const date = new Date(now);
    date.setDate(date.getDate() + offset);
    return date.toISOString().slice(0, 10);
  };
  const timestamp = now.toISOString();

  return {
    user: {
      id: 1,
      name: 'Focus Flow Demo',
      email: 'demo@focusflow.local',
      university: '',
      program: '',
      createdAt: timestamp,
    },
    settings: {
      theme: 'dark',
      focusMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      sessionsBeforeLongBreak: 4,
      autoTransition: true,
      notificationsEnabled: true,
      breakReminders: true,
      deadlineReminders: true,
      autoPauseMusic: true,
      defaultVolume: 65,
      autoStartMusic: false,
      shuffleMusic: false,
      selectedWindowsApps: [],
      activeBlockerProfile: 'Study Mode',
      blockerActive: false,
      language: 'en',
    },
    tasks: [
      {
        id: 1,
        title: 'Review algorithms and data structures',
        description: 'Practice graph traversal and shortest-path problems.',
        priority: 'High',
        category: 'Computer Science',
        deadline: dateOffset(1),
        completed: false,
        completedAt: null,
        linkedSessions: 2,
        createdAt: timestamp,
      },
      {
        id: 2,
        title: 'Read one chapter for the current course',
        description: 'Take short notes and list any questions for later review.',
        priority: 'Medium',
        category: 'Coursework',
        deadline: dateOffset(2),
        completed: false,
        completedAt: null,
        linkedSessions: 0,
        createdAt: timestamp,
      },
      {
        id: 3,
        title: 'Plan the next study session',
        description: 'Pick a realistic goal and prepare the materials you need.',
        priority: 'Low',
        category: 'Planning',
        deadline: today,
        completed: true,
        completedAt: timestamp,
        linkedSessions: 1,
        createdAt: timestamp,
      },
    ],
    sessions: [
      {
        id: 1,
        taskId: 1,
        sessionType: 'focus',
        plannedMinutes: 25,
        actualMinutes: 25,
        status: 'completed',
        startedAt: new Date(now.getTime() - 70 * 60 * 1000).toISOString(),
        endedAt: new Date(now.getTime() - 45 * 60 * 1000).toISOString(),
        notes: 'Demo focus session',
      },
      {
        id: 2,
        taskId: 1,
        sessionType: 'focus',
        plannedMinutes: 25,
        actualMinutes: 25,
        status: 'completed',
        startedAt: new Date(now.getTime() - 40 * 60 * 1000).toISOString(),
        endedAt: new Date(now.getTime() - 15 * 60 * 1000).toISOString(),
        notes: 'Demo focus session',
      },
    ],
    habits: [
      {
        id: 1,
        title: 'Complete a focused study session',
        category: 'Academic',
        targetDaysPerWeek: 5,
        streak: 3,
        completedDates: [dateOffset(-2), dateOffset(-1), today],
        createdAt: timestamp,
      },
      {
        id: 2,
        title: 'Take a short screen break',
        category: 'Wellness',
        targetDaysPerWeek: 7,
        streak: 2,
        completedDates: [dateOffset(-1), today],
        createdAt: timestamp,
      },
    ],
    goals: [
      {
        id: 1,
        title: 'Study for 2 hours this week',
        period: 'Weekly',
        targetHours: 8,
        loggedHours: 2.5,
        deadline: dateOffset(7),
        completed: false,
        createdAt: timestamp,
      },
      {
        id: 2,
        title: 'Finish one important course task',
        period: 'Daily',
        targetHours: 2,
        loggedHours: 1,
        deadline: today,
        completed: false,
        createdAt: timestamp,
      },
    ],
    notes: [
      {
        id: 1,
        title: 'Study plan',
        content: 'Focus on one topic at a time. Take a short break between sessions.',
        entryType: 'note',
        mood: 'Focused',
        tags: 'study, planning',
        updatedAt: timestamp,
        createdAt: timestamp,
      },
    ],
    achievements: [
      {
        id: 1,
        code: 'first-session',
        title: 'First Focus',
        description: 'Complete your first focus session.',
        thresholdType: 'sessions',
        thresholdValue: 1,
        unlocked: false,
        unlockedAt: null,
      },
    ],
    blockedWebsites: [
      {
        id: 1,
        domain: 'youtube.com',
        category: 'Social Media',
        profiles: ['Study Mode'],
        enabled: false,
        createdAt: timestamp,
      },
    ],
    dailyStatistics: Array.from({ length: 7 }, (_, index) => {
      const offset = index - 6;
      const focusMinutes = [50, 75, 25, 100, 50, 75, 50][index];
      return {
        date: dateOffset(offset),
        focusMinutes,
        completedTasks: index % 3,
        pomodoroCount: Math.floor(focusMinutes / 25),
        interruptedSessions: 0,
        productivityScore: Math.min(100, focusMinutes / 2),
      };
    }),
  };
}

function getDemoWorkspace(): WorkspaceSnapshot {
  const stored = localStorage.getItem(DEMO_WORKSPACE_KEY);
  if (stored) {
    return JSON.parse(stored) as WorkspaceSnapshot;
  }
  const workspace = createDemoWorkspace();
  localStorage.setItem(DEMO_WORKSPACE_KEY, JSON.stringify(workspace));
  return workspace;
}

function saveDemoWorkspace(workspace: WorkspaceSnapshot): WorkspaceSnapshot {
  localStorage.setItem(DEMO_WORKSPACE_KEY, JSON.stringify(workspace));
  return workspace;
}

function nextDemoId(items: Array<{ id: number }>): number {
  return items.reduce((largest, item) => Math.max(largest, item.id), 0) + 1;
}

function demoResponse<T>(url: string, options?: RequestInit): T {
  const method = options?.method ?? 'GET';
  const body =
    typeof options?.body === 'string'
      ? (JSON.parse(options.body) as Record<string, unknown>)
      : {};
  const workspace = getDemoWorkspace();
  const idFromPath = Number(url.match(/\/(\d+)(?:\/|$)/)?.[1]);
  let changed = false;

  if (url === '/api/auth/me') {
    return { user: { name: workspace.user.name, email: workspace.user.email } } as T;
  }
  if (url === '/api/auth/register' || url === '/api/auth/login') {
    return { user: { name: workspace.user.name, email: workspace.user.email } } as T;
  }
  if (url === '/api/auth/logout') {
    return { ok: true } as T;
  }
  if (url === '/api/bootstrap') {
    return workspace as T;
  }
  if (url === '/api/backup/export') {
    return {
      exportedAt: new Date().toISOString(),
      database: 'focusflow-demo',
      snapshot: workspace,
    } as T;
  }
  if (url === '/api/backup/import' && method === 'POST') {
    const imported = body.snapshot as WorkspaceSnapshot;
    if (!imported || !Array.isArray(imported.tasks)) {
      throw new ApiError('Invalid Focus Flow backup file format.', 400);
    }
    return saveDemoWorkspace(imported) as T;
  }
  if (url === '/api/settings' && method === 'PUT') {
    workspace.settings = { ...workspace.settings, ...body } as AppSettings;
    changed = true;
  } else if (url === '/api/tasks' && method === 'POST') {
    workspace.tasks.push({
      id: nextDemoId(workspace.tasks),
      title: String(body.title ?? '').trim(),
      description: String(body.description ?? ''),
      priority: (body.priority ?? 'Medium') as PriorityLevel,
      category: String(body.category ?? 'General'),
      deadline: String(body.deadline ?? new Date().toISOString().slice(0, 10)),
      completed: false,
      completedAt: null,
      linkedSessions: 0,
      createdAt: new Date().toISOString(),
    });
    changed = true;
  } else if (url.startsWith('/api/tasks/') && method === 'PUT') {
    workspace.tasks = workspace.tasks.map((task) =>
      task.id === idFromPath ? { ...task, ...body } : task
    );
    changed = true;
  } else if (url.startsWith('/api/tasks/') && method === 'DELETE') {
    workspace.tasks = workspace.tasks.filter((task) => task.id !== idFromPath);
    changed = true;
  } else if (url === '/api/sessions' && method === 'POST') {
    const startedAt = String(body.startedAt ?? new Date().toISOString());
    workspace.sessions.push({
      id: nextDemoId(workspace.sessions),
      taskId: body.taskId ? Number(body.taskId) : null,
      sessionType: (body.sessionType ?? 'focus') as WorkspaceSnapshot['sessions'][number]['sessionType'],
      plannedMinutes: Number(body.plannedMinutes ?? 25),
      actualMinutes: Number(body.actualMinutes ?? 25),
      status: (body.status ?? 'completed') as WorkspaceSnapshot['sessions'][number]['status'],
      startedAt,
      endedAt: String(body.endedAt ?? new Date().toISOString()),
      notes: String(body.notes ?? ''),
    });
    changed = true;
  } else if (url === '/api/habits' && method === 'POST') {
    workspace.habits.push({
      id: nextDemoId(workspace.habits),
      title: String(body.title ?? ''),
      category: String(body.category ?? 'Academic'),
      targetDaysPerWeek: Number(body.targetDaysPerWeek ?? 5),
      streak: 0,
      completedDates: [],
      createdAt: new Date().toISOString(),
    });
    changed = true;
  } else if (url.startsWith('/api/habits/') && url.endsWith('/toggle') && method === 'POST') {
    const date = String(body.date ?? new Date().toISOString().slice(0, 10));
    workspace.habits = workspace.habits.map((habit) => {
      if (habit.id !== idFromPath) return habit;
      const completedDates = habit.completedDates.includes(date)
        ? habit.completedDates.filter((entry) => entry !== date)
        : [...habit.completedDates, date].sort();
      return { ...habit, completedDates };
    });
    changed = true;
  } else if (url.startsWith('/api/habits/') && method === 'PUT') {
    workspace.habits = workspace.habits.map((habit) =>
      habit.id === idFromPath ? { ...habit, ...body } : habit
    );
    changed = true;
  } else if (url.startsWith('/api/habits/') && method === 'DELETE') {
    workspace.habits = workspace.habits.filter((habit) => habit.id !== idFromPath);
    changed = true;
  } else if (url === '/api/goals' && method === 'POST') {
    workspace.goals.push({
      id: nextDemoId(workspace.goals),
      title: String(body.title ?? ''),
      period: (body.period ?? 'Weekly') as WorkspaceSnapshot['goals'][number]['period'],
      targetHours: Number(body.targetHours ?? 10),
      loggedHours: 0,
      deadline: String(body.deadline ?? new Date().toISOString().slice(0, 10)),
      completed: false,
      createdAt: new Date().toISOString(),
    });
    changed = true;
  } else if (url.startsWith('/api/goals/') && method === 'PUT') {
    workspace.goals = workspace.goals.map((goal) =>
      goal.id === idFromPath ? { ...goal, ...body } : goal
    );
    changed = true;
  } else if (url.startsWith('/api/goals/') && method === 'DELETE') {
    workspace.goals = workspace.goals.filter((goal) => goal.id !== idFromPath);
    changed = true;
  } else if (url === '/api/notes' && method === 'POST') {
    const timestamp = new Date().toISOString();
    workspace.notes.push({
      id: nextDemoId(workspace.notes),
      title: String(body.title ?? ''),
      content: String(body.content ?? ''),
      entryType: body.entryType === 'journal' ? 'journal' : 'note',
      mood: String(body.mood ?? 'Focused'),
      tags: String(body.tags ?? ''),
      updatedAt: timestamp,
      createdAt: timestamp,
    });
    changed = true;
  } else if (url.startsWith('/api/notes/') && method === 'PUT') {
    workspace.notes = workspace.notes.map((note) =>
      note.id === idFromPath ? { ...note, ...body, updatedAt: new Date().toISOString() } : note
    );
    changed = true;
  } else if (url.startsWith('/api/notes/') && method === 'DELETE') {
    workspace.notes = workspace.notes.filter((note) => note.id !== idFromPath);
    changed = true;
  } else if (url === '/api/blocker/sites' && method === 'POST') {
    workspace.blockedWebsites.push({
      id: nextDemoId(workspace.blockedWebsites),
      domain: String(body.domain ?? ''),
      category: String(body.category ?? 'Custom'),
      profiles: Array.isArray(body.profiles) ? (body.profiles as string[]) : [],
      enabled: true,
      createdAt: new Date().toISOString(),
    });
    changed = true;
  } else if (url.startsWith('/api/blocker/sites/') && method === 'PUT') {
    workspace.blockedWebsites = workspace.blockedWebsites.map((site) =>
      site.id === idFromPath ? { ...site, ...body } : site
    );
    changed = true;
  } else if (url.startsWith('/api/blocker/sites/') && method === 'DELETE') {
    workspace.blockedWebsites = workspace.blockedWebsites.filter((site) => site.id !== idFromPath);
    changed = true;
  } else if (url === '/api/blocker/restore' && method === 'POST') {
    workspace.blockedWebsites = workspace.blockedWebsites.map((site) => ({
      ...site,
      enabled: false,
    }));
    changed = true;
  } else if (url === '/api/assistant/ask' && method === 'POST') {
    return {
      reply:
        'The Study Assistant needs the hosted API. Your tasks, notes, timer, and other workspace data continue to work in this browser demo.',
      offlineFallback: true,
    } as T;
  } else if (url === '/api/windows/status') {
    return {
      available: false,
      elevated: false,
      activeSessions: [],
      notificationSuppression: 'unsupported',
      limitation: 'Windows app restrictions are available in the desktop app only.',
    } as T;
  } else if (url === '/api/windows/apps') {
    return { applications: [] } as T;
  } else if (
    url === '/api/windows/companion/start' ||
    url === '/api/windows/restrictions/restore'
  ) {
    return {
      available: false,
      elevated: false,
      activeSessions: [],
      notificationSuppression: 'unsupported',
      limitation: 'Windows app restrictions are available in the desktop app only.',
    } as T;
  } else if (url === '/api/windows/restrictions/start') {
    throw new ApiError('Windows app restrictions are available in the desktop app only.', 503);
  } else {
    throw new ApiError(`Demo mode does not support ${method} ${url}.`, 501);
  }

  return (changed ? saveDemoWorkspace(workspace) : workspace) as T;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  if (isDemoMode) {
    return demoResponse<T>(url, options);
  }
  const headers = new Headers(options?.headers);
  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const sessionToken = localStorage.getItem(SESSION_TOKEN_KEY);
  if (sessionToken) {
    headers.set('Authorization', `Bearer ${sessionToken}`);
  }
  const res = await fetch(`${API_BASE_URL}${url}`, {
    ...options,
    headers,
    credentials: 'include',
  });
  if (!res.ok) {
    const payload = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new ApiError(payload.error || `HTTP ${res.status}`, res.status);
  }
  const payload = (await res.json()) as T & { sessionToken?: string };
  if (payload.sessionToken) {
    localStorage.setItem(SESSION_TOKEN_KEY, payload.sessionToken);
  }
  if (url === '/api/auth/logout') {
    localStorage.removeItem(SESSION_TOKEN_KEY);
  }
  return payload;
}

export const api = {
  authMe: async (): Promise<AuthenticatedUser | null> => {
    const response = await requestJson<{ user: AuthenticatedUser | null }>('/api/auth/me');
    return response.user;
  },

  register: (data: {
    name: string;
    email: string;
    password: string;
    university?: string;
    program?: string;
  }) =>
    requestJson<{ user: AuthenticatedUser }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  login: (data: { email: string; password: string }) =>
    requestJson<{ user: AuthenticatedUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  logout: () =>
    requestJson<{ ok: boolean }>('/api/auth/logout', {
      method: 'POST',
      body: JSON.stringify({}),
    }),

  bootstrap: () => requestJson<WorkspaceSnapshot>('/api/bootstrap'),

  createTask: (data: {
    title: string;
    description: string;
    priority: PriorityLevel;
    category: string;
    deadline: string;
  }) =>
    requestJson<WorkspaceSnapshot>('/api/tasks', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateTask: (
    id: number,
    data: Partial<{
      title: string;
      description: string;
      priority: PriorityLevel;
      category: string;
      deadline: string;
      completed: boolean;
    }>
  ) =>
    requestJson<WorkspaceSnapshot>(`/api/tasks/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  deleteTask: (id: number) =>
    requestJson<WorkspaceSnapshot>(`/api/tasks/${id}`, { method: 'DELETE' }),

  logSession: (data: {
    taskId?: number | null;
    sessionType: SessionKind;
    plannedMinutes: number;
    actualMinutes: number;
    status: SessionStatus;
    startedAt?: string;
    endedAt?: string;
    notes?: string;
  }) =>
    requestJson<WorkspaceSnapshot>('/api/sessions', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  createHabit: (data: { title: string; category: string; targetDaysPerWeek: number }) =>
    requestJson<WorkspaceSnapshot>('/api/habits', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateHabit: (
    id: number,
    data: Partial<{ title: string; category: string; targetDaysPerWeek: number }>
  ) =>
    requestJson<WorkspaceSnapshot>(`/api/habits/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  toggleHabitDate: (id: number, date: string) =>
    requestJson<WorkspaceSnapshot>(`/api/habits/${id}/toggle`, {
      method: 'POST',
      body: JSON.stringify({ date }),
    }),

  deleteHabit: (id: number) =>
    requestJson<WorkspaceSnapshot>(`/api/habits/${id}`, { method: 'DELETE' }),

  createGoal: (data: {
    title: string;
    period: 'Daily' | 'Weekly' | 'Monthly';
    targetHours: number;
    deadline: string;
  }) =>
    requestJson<WorkspaceSnapshot>('/api/goals', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateGoal: (id: number, data: Partial<{ loggedHours: number; targetHours: number }>) =>
    requestJson<WorkspaceSnapshot>(`/api/goals/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  deleteGoal: (id: number) =>
    requestJson<WorkspaceSnapshot>(`/api/goals/${id}`, { method: 'DELETE' }),

  createNote: (data: {
    title: string;
    content: string;
    entryType: 'note' | 'journal';
    mood: string;
    tags: string;
  }) =>
    requestJson<WorkspaceSnapshot>('/api/notes', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateNote: (
    id: number,
    data: Partial<{ title: string; content: string; mood: string; tags: string }>
  ) =>
    requestJson<WorkspaceSnapshot>(`/api/notes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  deleteNote: (id: number) =>
    requestJson<WorkspaceSnapshot>(`/api/notes/${id}`, { method: 'DELETE' }),

  addBlockedSite: (data: { domain: string; category: string; profiles: string[] }) =>
    requestJson<WorkspaceSnapshot>('/api/blocker/sites', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateBlockedSite: (id: number, data: Partial<{ enabled: boolean; profiles: string[] }>) =>
    requestJson<WorkspaceSnapshot>(`/api/blocker/sites/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  deleteBlockedSite: (id: number) =>
    requestJson<WorkspaceSnapshot>(`/api/blocker/sites/${id}`, { method: 'DELETE' }),

  restoreAllWebsites: () =>
    requestJson<WorkspaceSnapshot>('/api/blocker/restore', { method: 'POST' }),

  updateSettings: (data: Partial<AppSettings>) =>
    requestJson<WorkspaceSnapshot>('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  windowsCompanionStatus: () => requestJson<WindowsCompanionStatus>('/api/windows/status'),

  startWindowsCompanion: () =>
    requestJson<WindowsCompanionStatus>('/api/windows/companion/start', {
      method: 'POST',
      body: JSON.stringify({}),
    }),

  listWindowsApplications: () =>
    requestJson<{ applications: WindowsApplicationTarget[] }>('/api/windows/apps'),

  startWindowsRestrictions: (data: {
    applications: WindowsApplicationTarget[];
    durationSeconds: number;
  }) =>
    requestJson<{
      active: boolean;
      sessionId: string;
      expiresAt: string;
      applications: WindowsApplicationTarget[];
      activeRuleCount: number;
      notificationSuppression: 'unsupported';
      limitation: string;
    }>('/api/windows/restrictions/start', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  restoreWindowsRestrictions: (sessionId: string) =>
    requestJson<{ active: boolean; restoredRules: number; sessionId: string }>(
      '/api/windows/restrictions/restore',
      { method: 'POST', body: JSON.stringify({ sessionId }) }
    ),

  exportBackup: () =>
    requestJson<{ exportedAt: string; database: string; snapshot: WorkspaceSnapshot }>(
      '/api/backup/export'
    ),

  importBackup: (snapshot: WorkspaceSnapshot) =>
    requestJson<WorkspaceSnapshot>('/api/backup/import', {
      method: 'POST',
      body: JSON.stringify({ snapshot }),
    }),

  askAssistant: (data: { prompt: string; mode: string; language: 'en' | 'bn' }) =>
    requestJson<{ reply: string; offlineFallback: boolean; notice?: string }>(
      '/api/assistant/ask',
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    ),
};
