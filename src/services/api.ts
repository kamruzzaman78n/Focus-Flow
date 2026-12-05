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
