import 'dotenv/config';
import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID, createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import express from 'express';
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import fs from 'fs';
import net from 'node:net';
import path from 'path';
import { Pool } from 'pg';
import initSqlJs from 'sql.js';
import type { Database } from 'sql.js';
import { GoogleGenAI } from '@google/genai';

const PORT = Number(process.env.PORT || 3000);
const DB_PATH = path.resolve(process.cwd(), 'focusflow.db');
const AUTH_DB_PATH = path.resolve(process.cwd(), 'focusflow-auth.db');
const SESSION_COOKIE = 'focusflow_session';
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;
const WINDOWS_COMPANION_PIPE = '\\\\.\\pipe\\FocusFlowFirewallCompanion';
const WINDOWS_COMPANION_SCRIPT = path.resolve(
  process.cwd(),
  'windows-companion',
  'FocusFlowFirewall.ps1'
);

interface WindowsApplicationTarget {
  id: string;
  name: string;
  path: string;
  supported: boolean;
}

interface WindowsCompanionStatus {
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

function requestWindowsCompanion<T>(request: Record<string, unknown>): Promise<T> {
  if (process.platform !== 'win32') {
    return Promise.reject(new Error('The Windows Firewall companion is available only on Windows.'));
  }

  return new Promise((resolve, reject) => {
    const socket = net.createConnection(WINDOWS_COMPANION_PIPE);
    let response = '';
    let settled = false;
    const timeout = setTimeout(() => {
      if (settled) return;
      settled = true;
      socket.destroy();
      reject(new Error('Windows companion did not respond before the request timed out.'));
    }, 15000);

    const finish = (error?: Error, data?: T) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      socket.destroy();
      if (error) reject(error);
      else resolve(data as T);
    };

    socket.setEncoding('utf8');
    socket.on('connect', () => socket.write(`${JSON.stringify(request)}\n`));
    socket.on('data', (chunk: string) => {
      response += chunk;
      const newline = response.indexOf('\n');
      if (newline < 0) return;
      try {
        const envelope = JSON.parse(response.slice(0, newline)) as {
          ok: boolean;
          data?: T;
          error?: string;
        };
        if (!envelope.ok || envelope.data === undefined) {
          finish(new Error(envelope.error || 'Windows companion rejected the request.'));
          return;
        }
        finish(undefined, envelope.data);
      } catch (error) {
        finish(error instanceof Error ? error : new Error('Invalid Windows companion response.'));
      }
    });
    socket.on('error', (error) => finish(error));
    socket.on('close', () => {
      if (!settled) finish(new Error('Windows companion connection closed without a response.'));
    });
  });
}

function getWindowsCompanionStatus(): Promise<WindowsCompanionStatus> {
  return requestWindowsCompanion<WindowsCompanionStatus>({ command: 'ping' });
}

function validateWindowsApplications(value: unknown): WindowsApplicationTarget[] {
  if (!Array.isArray(value) || value.length > 20) {
    throw new Error('Select no more than 20 supported desktop applications.');
  }

  const targets = value.map((item): WindowsApplicationTarget => {
    const candidate = item as Partial<WindowsApplicationTarget>;
    const name = String(candidate.name ?? '').trim();
    const program = path.resolve(String(candidate.path ?? ''));
    if (
      !name ||
      name.length > 100 ||
      path.extname(program).toLowerCase() !== '.exe' ||
      !fs.existsSync(program) ||
      !fs.statSync(program).isFile()
    ) {
      throw new Error(`Unsupported executable target: ${name || 'unnamed application'}`);
    }

    const windowsDirectory = process.env.SystemRoot;
    if (
      windowsDirectory &&
      program.toLowerCase().startsWith(`${path.resolve(windowsDirectory).toLowerCase()}\\`)
    ) {
      throw new Error('Windows system executables cannot be selected.');
    }
    return { id: program.toLowerCase(), name, path: program, supported: true };
  });

  if (new Set(targets.map((target) => target.id)).size !== targets.length) {
    throw new Error('Duplicate executable paths are not allowed.');
  }
  return targets;
}

interface DatabaseContext {
  database: Database;
  filePath: string;
  storageKey: string;
}

interface AccountProfile {
  id: number;
  name: string;
  email: string;
  university: string;
  program: string;
}

const databaseContext = new AsyncLocalStorage<DatabaseContext>();
let defaultDatabaseContext: DatabaseContext | null = null;
let sqlModule: Awaited<ReturnType<typeof initSqlJs>> | null = null;
let authDatabase: Database | null = null;
let postgresPool: Pool | null = null;
const accountDatabaseContexts = new Map<number, DatabaseContext>();

function currentDatabaseContext(): DatabaseContext {
  const context = databaseContext.getStore() ?? defaultDatabaseContext;
  if (!context) {
    throw new Error('Workspace database is not initialized.');
  }
  return context;
}

function currentDatabase(): Database {
  return currentDatabaseContext().database;
}

async function persistDatabase(): Promise<void> {
  const context = currentDatabaseContext();
  const contents = Buffer.from(context.database.export());
  if (postgresPool) {
    await postgresPool.query(
      `INSERT INTO focusflow_state (state_key, payload)
       VALUES ($1, $2)
       ON CONFLICT (state_key) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
      [context.storageKey, contents]
    );
    return;
  }
  fs.writeFileSync(context.filePath, contents);
}

async function runInTransaction<T>(work: () => T): Promise<T> {
  const context = currentDatabaseContext();
  const originalDatabase = Buffer.from(context.database.export());
  let committed = false;
  context.database.run('BEGIN TRANSACTION;');
  try {
    const result = work();
    context.database.run('COMMIT;');
    committed = true;
    await persistDatabase();
    return result;
  } catch (err) {
    if (committed && sqlModule) {
      context.database.close();
      context.database = new sqlModule.Database(originalDatabase);
    } else {
      context.database.run('ROLLBACK;');
    }
    throw err;
  }
}

function queryAll<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): T[] {
  const stmt = currentDatabase().prepare(sql);
  try {
    if (params.length > 0) {
      stmt.bind(params);
    }
    const rows: T[] = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject() as T);
    }
    return rows;
  } finally {
    stmt.free();
  }
}

function queryOne<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): T | null {
  const rows = queryAll<T>(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

function queryAuthOne<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): T | null {
  if (!authDatabase) {
    throw new Error('Authentication database is not initialized.');
  }
  const stmt = authDatabase.prepare(sql);
  try {
    if (params.length > 0) stmt.bind(params);
    return stmt.step() ? (stmt.getAsObject() as T) : null;
  } finally {
    stmt.free();
  }
}

function executeAuth(sql: string, params: unknown[] = []): void {
  if (!authDatabase) {
    throw new Error('Authentication database is not initialized.');
  }
  const stmt = authDatabase.prepare(sql);
  try {
    stmt.run(params);
  } finally {
    stmt.free();
  }
}

async function persistAuthDatabase(): Promise<void> {
  if (!authDatabase) {
    throw new Error('Authentication database is not initialized.');
  }
  const contents = Buffer.from(authDatabase.export());
  if (postgresPool) {
    await postgresPool.query(
      `INSERT INTO focusflow_state (state_key, payload)
       VALUES ('auth', $1)
       ON CONFLICT (state_key) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
      [contents]
    );
    return;
  }
  fs.writeFileSync(AUTH_DB_PATH, contents);
}

async function loadDatabaseBytes(storageKey: string, filePath: string): Promise<Buffer | null> {
  if (postgresPool) {
    const result = await postgresPool.query<{ payload: Buffer }>(
      'SELECT payload FROM focusflow_state WHERE state_key = $1',
      [storageKey]
    );
    return result.rows[0]?.payload ?? null;
  }
  return fs.existsSync(filePath) ? fs.readFileSync(filePath) : null;
}

type AsyncRouteHandler = (
  req: Request,
  res: Response,
  next: NextFunction
) => Promise<unknown>;

function asyncRoute(handler: AsyncRouteHandler): RequestHandler {
  return (req, res, next) => {
    void handler(req, res, next).catch(next);
  };
}

function readCookie(req: Request, name: string): string | null {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return null;
  const cookie = cookieHeader
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));
  return cookie ? cookie.slice(name.length + 1) : null;
}

function setSessionCookie(res: Response, token: string): void {
  const cookiePolicy =
    process.env.NODE_ENV === 'production' ? '; Secure; SameSite=None' : '; SameSite=Lax';
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=${token}; HttpOnly${cookiePolicy}; Path=/; Max-Age=${SESSION_MAX_AGE_SECONDS}`
  );
}

function clearSessionCookie(res: Response): void {
  const cookiePolicy =
    process.env.NODE_ENV === 'production' ? '; Secure; SameSite=None' : '; SameSite=Lax';
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=; HttpOnly${cookiePolicy}; Path=/; Max-Age=0`
  );
}

function hashSessionToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

async function derivePasswordHash(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(
      password,
      salt,
      64,
      { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 },
      (error, derivedKey) => {
        if (error) reject(error);
        else resolve(derivedKey);
      }
    );
  });
}

async function createSession(accountId: number, res: Response): Promise<string> {
  const token = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000).toISOString();
  executeAuth(
    'INSERT INTO AuthSessions (token_hash, account_id, expires_at) VALUES (?, ?, ?)',
    [hashSessionToken(token), accountId, expiresAt]
  );
  await persistAuthDatabase();
  setSessionCookie(res, token);
  return token;
}

function getSessionAccount(req: Request): AccountProfile | null {
  const authorization = req.headers.authorization;
  const bearerToken =
    authorization?.startsWith('Bearer ') === true ? authorization.slice('Bearer '.length) : null;
  const token = bearerToken ?? readCookie(req, SESSION_COOKIE);
  if (!token || !authDatabase) return null;
  return queryAuthOne<AccountProfile>(
    `SELECT a.id, a.name, a.email, a.university, a.program
     FROM AuthSessions s
     JOIN AuthAccounts a ON a.id = s.account_id
     WHERE s.token_hash = ? AND s.expires_at > ?`,
    [hashSessionToken(token), new Date().toISOString()]
  );
}

async function getAccountDatabase(account: AccountProfile): Promise<DatabaseContext> {
  const cached = accountDatabaseContexts.get(account.id);
  if (cached) return cached;

  const filePath = path.resolve(process.cwd(), `focusflow-user-${account.id}.db`);
  const context = await initializeDatabase(filePath, account, `workspace:${account.id}`);
  accountDatabaseContexts.set(account.id, context);
  return context;
}

function execPrepared(sql: string, params: unknown[] = []): void {
  const stmt = currentDatabase().prepare(sql);
  try {
    stmt.run(params);
  } finally {
    stmt.free();
  }
}

function isoDateOffset(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return d.toISOString().slice(0, 10);
}

function computeProductivityScore(
  focusMinutes: number,
  completedTasks: number,
  pomodoroCount: number,
  interruptedSessions: number
): number {
  const focusComponent = Math.min(55, Math.round((focusMinutes / 150) * 55));
  const taskComponent = Math.min(30, completedTasks * 10);
  const pomoComponent = Math.min(15, pomodoroCount * 3);
  const penalty = interruptedSessions * 5;
  return Math.max(0, Math.min(100, focusComponent + taskComponent + pomoComponent - penalty));
}

function computeStudyStreak(): number {
  const stats = queryAll<{ date: string; focus_minutes: number }>(
    'SELECT date, focus_minutes FROM DailyStatistics WHERE focus_minutes > 0 ORDER BY date DESC'
  );
  if (stats.length === 0) return 0;

  const activeSet = new Set(stats.map((s) => s.date));
  const today = isoDateOffset(0);
  const yesterday = isoDateOffset(-1);

  let cursorOffset = activeSet.has(today) ? 0 : activeSet.has(yesterday) ? -1 : null;
  if (cursorOffset === null) return 0;

  let streak = 0;
  while (activeSet.has(isoDateOffset(cursorOffset))) {
    streak += 1;
    cursorOffset -= 1;
  }
  return streak;
}

function evaluateAchievements(): void {
  const completedFocusSessionsRow = queryOne<{ cnt: number }>(
    "SELECT COUNT(*) as cnt FROM Sessions WHERE status = 'completed' AND session_type IN ('focus', 'deep_focus')"
  );
  const totalFocusMinutesRow = queryOne<{ mins: number }>(
    "SELECT COALESCE(SUM(actual_minutes), 0) as mins FROM Sessions WHERE status = 'completed' AND session_type IN ('focus', 'deep_focus')"
  );
  const completedTasksRow = queryOne<{ cnt: number }>(
    'SELECT COUNT(*) as cnt FROM Tasks WHERE completed = 1'
  );

  const sessionCount = Number(completedFocusSessionsRow?.cnt ?? 0);
  const focusHours = Number(totalFocusMinutesRow?.mins ?? 0) / 60;
  const completedTasks = Number(completedTasksRow?.cnt ?? 0);
  const streak = computeStudyStreak();
  const nowIso = new Date().toISOString();

  const achievements = queryAll<{
    id: number;
    threshold_type: string;
    threshold_value: number;
    unlocked: number;
  }>('SELECT id, threshold_type, threshold_value, unlocked FROM Achievements');

  for (const ach of achievements) {
    if (ach.unlocked === 1) continue;
    let qualifies = false;
    if (ach.threshold_type === 'sessions' && sessionCount >= ach.threshold_value) {
      qualifies = true;
    } else if (ach.threshold_type === 'tasks' && completedTasks >= ach.threshold_value) {
      qualifies = true;
    } else if (ach.threshold_type === 'streak' && streak >= ach.threshold_value) {
      qualifies = true;
    } else if (ach.threshold_type === 'focus_hours' && focusHours >= ach.threshold_value) {
      qualifies = true;
    }
    if (qualifies) {
      execPrepared(
        'UPDATE Achievements SET unlocked = 1, unlocked_at = ? WHERE id = ?',
        [nowIso, ach.id]
      );
    }
  }
}

async function initializeDatabase(
  filePath = DB_PATH,
  profile?: Omit<AccountProfile, 'id'>,
  storageKey = 'workspace:default'
): Promise<DatabaseContext> {
  sqlModule ??= await initSqlJs({
    locateFile: (file: string) => path.resolve(process.cwd(), 'node_modules/sql.js/dist', file),
  });

  const savedBytes = await loadDatabaseBytes(storageKey, filePath);
  const database = savedBytes
    ? new sqlModule.Database(savedBytes)
    : new sqlModule.Database();
  const context = { database, filePath, storageKey };

  await databaseContext.run(context, async () => {
    currentDatabase().run('PRAGMA foreign_keys = ON;');

    currentDatabase().run(`
    CREATE TABLE IF NOT EXISTS Users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      university TEXT NOT NULL,
      program TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS Tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL DEFAULT 1,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      priority TEXT NOT NULL CHECK(priority IN ('Low', 'Medium', 'High')),
      category TEXT NOT NULL,
      deadline TEXT NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0,
      completed_at TEXT,
      linked_sessions INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES Users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS Sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL DEFAULT 1,
      task_id INTEGER,
      session_type TEXT NOT NULL,
      planned_minutes INTEGER NOT NULL,
      actual_minutes INTEGER NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('completed', 'interrupted')),
      started_at TEXT NOT NULL,
      ended_at TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      FOREIGN KEY(user_id) REFERENCES Users(id) ON DELETE CASCADE,
      FOREIGN KEY(task_id) REFERENCES Tasks(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS Settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS Habits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL DEFAULT 1,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      target_days_per_week INTEGER NOT NULL DEFAULT 5,
      streak INTEGER NOT NULL DEFAULT 0,
      completed_dates_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES Users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS Goals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL DEFAULT 1,
      title TEXT NOT NULL,
      period TEXT NOT NULL CHECK(period IN ('Daily', 'Weekly', 'Monthly')),
      target_hours REAL NOT NULL,
      logged_hours REAL NOT NULL DEFAULT 0,
      deadline TEXT NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES Users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS Notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL DEFAULT 1,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      entry_type TEXT NOT NULL CHECK(entry_type IN ('note', 'journal')),
      mood TEXT NOT NULL DEFAULT 'Focused',
      tags TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES Users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS Achievements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      threshold_type TEXT NOT NULL,
      threshold_value REAL NOT NULL,
      unlocked INTEGER NOT NULL DEFAULT 0,
      unlocked_at TEXT
    );

    CREATE TABLE IF NOT EXISTS BlockedWebsites (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      domain TEXT UNIQUE NOT NULL,
      category TEXT NOT NULL,
      profiles_json TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS DailyStatistics (
      date TEXT PRIMARY KEY,
      focus_minutes INTEGER NOT NULL DEFAULT 0,
      completed_tasks INTEGER NOT NULL DEFAULT 0,
      pomodoro_count INTEGER NOT NULL DEFAULT 0,
      interrupted_sessions INTEGER NOT NULL DEFAULT 0,
      productivity_score INTEGER NOT NULL DEFAULT 0
    );
  `);

    const existingUser = queryOne<{ id: number; name: string }>(
      'SELECT id, name FROM Users LIMIT 1'
    );
    if (!existingUser && profile) {
      const nowIso = new Date().toISOString();
      await runInTransaction(() => {
        execPrepared(
          'INSERT INTO Users (name, email, university, program, created_at) VALUES (?, ?, ?, ?, ?)',
          [profile.name, profile.email, profile.university, profile.program, nowIso]
        );
        const defaults: Record<string, string> = {
          theme: 'dark',
          focusMinutes: '25',
          shortBreakMinutes: '5',
          longBreakMinutes: '15',
          sessionsBeforeLongBreak: '4',
          autoTransition: 'true',
          notificationsEnabled: 'true',
          breakReminders: 'true',
          deadlineReminders: 'true',
          autoPauseMusic: 'true',
          defaultVolume: '65',
          autoStartMusic: 'false',
          shuffleMusic: 'false',
          selectedWindowsApps: '[]',
          activeBlockerProfile: 'Study Mode',
          blockerActive: 'false',
          language: 'en',
        };
        for (const [key, value] of Object.entries(defaults)) {
          execPrepared('INSERT INTO Settings (key, value, updated_at) VALUES (?, ?, ?)', [
            key,
            value,
            nowIso,
          ]);
        }
      });
    } else if (existingUser) {
      await runInTransaction(() => {
      if (existingUser.name === 'Anika Rahman') {
        execPrepared('UPDATE Users SET name = ? WHERE id = ?', [
          'MD.Kamruzzaman',
          existingUser.id,
        ]);
      }
      evaluateAchievements();
      });
    }

    await persistDatabase();
  });

  return context;
}

async function seedInitialData(): Promise<void> {
  const nowIso = new Date().toISOString();
  const today = isoDateOffset(0);

  await runInTransaction(() => {
    execPrepared(
      'INSERT INTO Users (name, email, university, program, created_at) VALUES (?, ?, ?, ?, ?)',
      [
        'MD.Kamruzzaman',
        'anika.rahman@cse.university.edu',
        'Department of Computer Science & Engineering',
        'BSc in Software Development (Final Year)',
        nowIso,
      ]
    );

    const defaultSettings: Record<string, string> = {
      theme: 'dark',
      focusMinutes: '25',
      shortBreakMinutes: '5',
      longBreakMinutes: '15',
      sessionsBeforeLongBreak: '4',
      autoTransition: 'true',
      notificationsEnabled: 'true',
      breakReminders: 'true',
      deadlineReminders: 'true',
      autoPauseMusic: 'true',
      defaultVolume: '65',
      autoStartMusic: 'false',
      shuffleMusic: 'false',
      selectedWindowsApps: '[]',
      activeBlockerProfile: 'Study Mode',
      blockerActive: 'false',
      language: 'en',
    };

    for (const [k, v] of Object.entries(defaultSettings)) {
      execPrepared('INSERT INTO Settings (key, value, updated_at) VALUES (?, ?, ?)', [
        k,
        v,
        nowIso,
      ]);
    }

    const seedTasks = [
      [
        1,
        'Implement SQLite DAO & PreparedStatement Layer',
        'Complete JDBC connection manager and transaction wrapper for Focus Flow Phase 5.',
        'High',
        'Software Engineering',
        isoDateOffset(1),
        0,
        null,
        3,
        nowIso,
      ],
      [
        1,
        'Revise Graph Shortest-Path & Dijkstra Complexity Proof',
        'Work through priority-queue relaxation invariants and practice past exam problems.',
        'High',
        'Algorithms',
        isoDateOffset(2),
        0,
        null,
        2,
        nowIso,
      ],
      [
        1,
        'Draft BSc Thesis Chapter 4: System Architecture & ER Diagram',
        'Document MVC package separation, SQLite 10-table schema, and sequence flows.',
        'Medium',
        'BSc Thesis',
        isoDateOffset(4),
        0,
        null,
        1,
        nowIso,
      ],
      [
        1,
        'Configure JavaFX 21 Maven pom.xml & Module Path',
        'Verify JDK 21, Maven 3.9, and open first styled desktop stage in VS Code.',
        'High',
        'Software Engineering',
        isoDateOffset(-1),
        1,
        nowIso,
        2,
        nowIso,
      ],
      [
        1,
        'Complete Database Normalization Problem Set 3',
        'Verify BCNF and 3NF decompositions with dependency preservation proofs.',
        'Medium',
        'Database Systems',
        today,
        1,
        nowIso,
        2,
        nowIso,
      ],
      [
        1,
        'Review Operating Systems Thread Synchronization Notes',
        'Summarize mutexes, semaphores, and ScheduledExecutorService timer accuracy.',
        'Low',
        'Operating Systems',
        isoDateOffset(5),
        0,
        null,
        0,
        nowIso,
      ],
    ];

    for (const t of seedTasks) {
      execPrepared(
        `INSERT INTO Tasks (user_id, title, description, priority, category, deadline, completed, completed_at, linked_sessions, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        t
      );
    }

    const weekPlan = [
      { offset: -6, mins: 75, tasks: 2, pomos: 3, interrupted: 0 },
      { offset: -5, mins: 100, tasks: 3, pomos: 4, interrupted: 1 },
      { offset: -4, mins: 50, tasks: 1, pomos: 2, interrupted: 0 },
      { offset: -3, mins: 125, tasks: 3, pomos: 5, interrupted: 0 },
      { offset: -2, mins: 100, tasks: 2, pomos: 4, interrupted: 0 },
      { offset: -1, mins: 125, tasks: 3, pomos: 5, interrupted: 0 },
      { offset: 0, mins: 75, tasks: 2, pomos: 3, interrupted: 0 },
    ];

    for (const day of weekPlan) {
      const dateStr = isoDateOffset(day.offset);
      const score = computeProductivityScore(day.mins, day.tasks, day.pomos, day.interrupted);
      execPrepared(
        `INSERT INTO DailyStatistics (date, focus_minutes, completed_tasks, pomodoro_count, interrupted_sessions, productivity_score)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [dateStr, day.mins, day.tasks, day.pomos, day.interrupted, score]
      );

      for (let i = 0; i < day.pomos; i++) {
        const start = new Date(`${dateStr}T09:${String((i * 30) % 60).padStart(2, '0')}:00.000Z`);
        const end = new Date(start.getTime() + 25 * 60 * 1000);
        execPrepared(
          `INSERT INTO Sessions (user_id, task_id, session_type, planned_minutes, actual_minutes, status, started_at, ended_at, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            1,
            (i % 3) + 1,
            'focus',
            25,
            25,
            'completed',
            start.toISOString(),
            end.toISOString(),
            'Focused Pomodoro block',
          ]
        );
      }
    }

    const recentDates = [
      isoDateOffset(-4),
      isoDateOffset(-3),
      isoDateOffset(-2),
      isoDateOffset(-1),
      today,
    ];
    const seedHabits = [
      [
        1,
        '2 Hours Deep Algorithm & Coding Practice',
        'Academic',
        6,
        5,
        JSON.stringify(recentDates),
        nowIso,
      ],
      [
        1,
        'Phone-Free First 45 Minutes After Waking',
        'Digital Wellness',
        7,
        4,
        JSON.stringify(recentDates.slice(1)),
        nowIso,
      ],
      [
        1,
        '20-20-20 Eye Rest & Hydration During Study',
        'Health',
        7,
        5,
        JSON.stringify(recentDates),
        nowIso,
      ],
      [
        1,
        'Evening Study Journal & Tomorrow Top-3 Plan',
        'Reflection',
        5,
        3,
        JSON.stringify(recentDates.slice(2)),
        nowIso,
      ],
    ];

    for (const h of seedHabits) {
      execPrepared(
        `INSERT INTO Habits (user_id, title, category, target_days_per_week, streak, completed_dates_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        h
      );
    }

    const seedGoals = [
      [1, 'Complete 2.5 Hours of Distraction-Free Study Today', 'Daily', 2.5, 1.25, today, 0, nowIso],
      [
        1,
        'Log 16 Focus Hours on BSc Capstone & Core CS Courses',
        'Weekly',
        16,
        10.8,
        isoDateOffset(4),
        0,
        nowIso,
      ],
      [
        1,
        'Reach 60 Monthly Deep-Work Hours Before Final Exams',
        'Monthly',
        60,
        38.5,
        isoDateOffset(18),
        0,
        nowIso,
      ],
    ];

    for (const g of seedGoals) {
      execPrepared(
        `INSERT INTO Goals (user_id, title, period, target_hours, logged_hours, deadline, completed, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        g
      );
    }

    const seedNotes = [
      [
        1,
        'Timestamp-Based Pomodoro Accuracy Architecture',
        'Avoid subtracting 1 second inside a timer callback because thread scheduling jitter accumulates drift over 25 minutes.\n\nInstead:\n1. Store targetEpochMillis = System.currentTimeMillis() + durationMillis.\n2. Every 200ms on ScheduledExecutorService, compute remainingMillis = Math.max(0, targetEpochMillis - System.currentTimeMillis()).\n3. Marshal UI updates onto the JavaFX Application Thread via Platform.runLater().',
        'note',
        'Focused',
        'JavaFX, Concurrency, Architecture',
        nowIso,
        nowIso,
      ],
      [
        1,
        'Daily Study Reflection — Morning Capstone Sprint',
        'Completed three uninterrupted 25-minute Pomodoro blocks with Gentle Rain enabled in the Music Studio. Blocking YouTube and Instagram during Study Mode prevented habitual tab-switching while debugging SQLite foreign-key constraints.',
        'journal',
        'Calm',
        'Reflection, Deep Work',
        nowIso,
        nowIso,
      ],
    ];

    for (const n of seedNotes) {
      execPrepared(
        `INSERT INTO Notes (user_id, title, content, entry_type, mood, tags, updated_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        n
      );
    }

    const seedAchievements = [
      [
        'FIRST_FOCUS',
        'First Focus Session',
        'Complete your very first uninterrupted Pomodoro or Deep Focus session.',
        'sessions',
        1,
      ],
      [
        'FIVE_SESSIONS',
        'Five Focus Sessions',
        'Complete 5 verified focus sessions stored in SQLite.',
        'sessions',
        5,
      ],
      [
        'TEN_TASKS',
        'Ten Completed Tasks',
        'Finish 10 academic or project tasks in the Task Manager.',
        'tasks',
        10,
      ],
      [
        'STREAK_3',
        'Three-Day Study Streak',
        'Maintain active daily focus sessions across 3 consecutive days.',
        'streak',
        3,
      ],
      [
        'STREAK_7',
        'Seven-Day Study Streak',
        'Maintain active daily focus sessions across 7 consecutive days.',
        'streak',
        7,
      ],
      [
        'TEN_HOURS',
        'Ten Hours of Focus',
        'Accumulate at least 10 total hours of completed focus time.',
        'focus_hours',
        10,
      ],
    ];

    for (const a of seedAchievements) {
      execPrepared(
        `INSERT INTO Achievements (code, title, description, threshold_type, threshold_value, unlocked, unlocked_at)
         VALUES (?, ?, ?, ?, ?, 0, NULL)`,
        a
      );
    }

    const seedBlocked = [
      ['facebook.com', 'Social Media', JSON.stringify(['Study Mode', 'Exam Mode', 'Work Mode']), 1, nowIso],
      ['youtube.com', 'Video Streaming', JSON.stringify(['Exam Mode', 'Custom Mode']), 1, nowIso],
      ['instagram.com', 'Social Media', JSON.stringify(['Study Mode', 'Exam Mode', 'Work Mode']), 1, nowIso],
      ['tiktok.com', 'Short-Form Video', JSON.stringify(['Study Mode', 'Exam Mode', 'Work Mode']), 1, nowIso],
      ['reddit.com', 'Forums', JSON.stringify(['Exam Mode']), 1, nowIso],
    ];

    for (const b of seedBlocked) {
      execPrepared(
        `INSERT INTO BlockedWebsites (domain, category, profiles_json, enabled, created_at)
         VALUES (?, ?, ?, ?, ?)`,
        b
      );
    }

    evaluateAchievements();
  });
}

function getWorkspaceSnapshot() {
  const userRow = queryOne<Record<string, unknown>>('SELECT * FROM Users LIMIT 1');
  const settingsRows = queryAll<{ key: string; value: string }>('SELECT key, value FROM Settings');
  const settingsMap: Record<string, string> = {};
  for (const row of settingsRows) {
    settingsMap[row.key] = row.value;
  }

  const tasks = queryAll<Record<string, unknown>>(
    'SELECT * FROM Tasks ORDER BY completed ASC, deadline ASC, id DESC'
  ).map((r) => ({
    id: Number(r.id),
    title: String(r.title),
    description: String(r.description || ''),
    priority: String(r.priority),
    category: String(r.category),
    deadline: String(r.deadline),
    completed: Number(r.completed) === 1,
    completedAt: r.completed_at ? String(r.completed_at) : null,
    linkedSessions: Number(r.linked_sessions || 0),
    createdAt: String(r.created_at),
  }));

  const sessions = queryAll<Record<string, unknown>>(
    'SELECT * FROM Sessions ORDER BY ended_at DESC LIMIT 50'
  ).map((r) => ({
    id: Number(r.id),
    taskId: r.task_id !== null && r.task_id !== undefined ? Number(r.task_id) : null,
    sessionType: String(r.session_type),
    plannedMinutes: Number(r.planned_minutes),
    actualMinutes: Number(r.actual_minutes),
    status: String(r.status),
    startedAt: String(r.started_at),
    endedAt: String(r.ended_at),
    notes: String(r.notes || ''),
  }));

  const habits = queryAll<Record<string, unknown>>('SELECT * FROM Habits ORDER BY id ASC').map(
    (r) => ({
      id: Number(r.id),
      title: String(r.title),
      category: String(r.category),
      targetDaysPerWeek: Number(r.target_days_per_week),
      streak: Number(r.streak),
      completedDates: JSON.parse(String(r.completed_dates_json || '[]')),
      createdAt: String(r.created_at),
    })
  );

  const goals = queryAll<Record<string, unknown>>('SELECT * FROM Goals ORDER BY id ASC').map((r) => ({
    id: Number(r.id),
    title: String(r.title),
    period: String(r.period),
    targetHours: Number(r.target_hours),
    loggedHours: Number(r.logged_hours),
    deadline: String(r.deadline),
    completed: Number(r.completed) === 1,
    createdAt: String(r.created_at),
  }));

  const notes = queryAll<Record<string, unknown>>(
    'SELECT * FROM Notes ORDER BY updated_at DESC'
  ).map((r) => ({
    id: Number(r.id),
    title: String(r.title),
    content: String(r.content),
    entryType: String(r.entry_type),
    mood: String(r.mood),
    tags: String(r.tags),
    updatedAt: String(r.updated_at),
    createdAt: String(r.created_at),
  }));

  const achievements = queryAll<Record<string, unknown>>(
    'SELECT * FROM Achievements ORDER BY id ASC'
  ).map((r) => ({
    id: Number(r.id),
    code: String(r.code),
    title: String(r.title),
    description: String(r.description),
    thresholdType: String(r.threshold_type),
    thresholdValue: Number(r.threshold_value),
    unlocked: Number(r.unlocked) === 1,
    unlockedAt: r.unlocked_at ? String(r.unlocked_at) : null,
  }));

  const blockedWebsites = queryAll<Record<string, unknown>>(
    'SELECT * FROM BlockedWebsites ORDER BY domain ASC'
  ).map((r) => ({
    id: Number(r.id),
    domain: String(r.domain),
    category: String(r.category),
    profiles: JSON.parse(String(r.profiles_json || '[]')),
    enabled: Number(r.enabled) === 1,
    createdAt: String(r.created_at),
  }));

  const dailyStatistics = queryAll<Record<string, unknown>>(
    'SELECT * FROM DailyStatistics ORDER BY date DESC LIMIT 90'
  ).map((r) => ({
    date: String(r.date),
    focusMinutes: Number(r.focus_minutes),
    completedTasks: Number(r.completed_tasks),
    pomodoroCount: Number(r.pomodoro_count),
    interruptedSessions: Number(r.interrupted_sessions),
    productivityScore: Number(r.productivity_score),
  })).sort((a, b) => a.date.localeCompare(b.date));

  return {
    user: {
      id: Number(userRow?.id ?? 1),
      name: String(userRow?.name ?? 'Student'),
      email: String(userRow?.email ?? ''),
      university: String(userRow?.university ?? ''),
      program: String(userRow?.program ?? ''),
      createdAt: String(userRow?.created_at ?? new Date().toISOString()),
    },
    settings: {
      theme: (settingsMap.theme === 'light' ? 'light' : 'dark') as 'dark' | 'light',
      focusMinutes: Number(settingsMap.focusMinutes || 25),
      shortBreakMinutes: Number(settingsMap.shortBreakMinutes || 5),
      longBreakMinutes: Number(settingsMap.longBreakMinutes || 15),
      sessionsBeforeLongBreak: Number(settingsMap.sessionsBeforeLongBreak || 4),
      autoTransition: settingsMap.autoTransition !== 'false',
      notificationsEnabled: settingsMap.notificationsEnabled !== 'false',
      breakReminders: settingsMap.breakReminders !== 'false',
      deadlineReminders: settingsMap.deadlineReminders !== 'false',
      autoPauseMusic: settingsMap.autoPauseMusic !== 'false',
      defaultVolume: Number(settingsMap.defaultVolume || 65),
      autoStartMusic: settingsMap.autoStartMusic === 'true',
      shuffleMusic: settingsMap.shuffleMusic === 'true',
      selectedWindowsApps: (() => {
        try {
          const value: unknown = JSON.parse(settingsMap.selectedWindowsApps || '[]');
          return Array.isArray(value)
            ? value.filter(
                (item): item is WindowsApplicationTarget =>
                  typeof item === 'object' &&
                  item !== null &&
                  typeof (item as WindowsApplicationTarget).id === 'string' &&
                  typeof (item as WindowsApplicationTarget).name === 'string' &&
                  typeof (item as WindowsApplicationTarget).path === 'string' &&
                  (item as WindowsApplicationTarget).supported === true
              )
            : [];
        } catch {
          return [];
        }
      })(),
      activeBlockerProfile: settingsMap.activeBlockerProfile || 'Study Mode',
      blockerActive: settingsMap.blockerActive === 'true',
      language: (settingsMap.language === 'bn' ? 'bn' : 'en') as 'en' | 'bn',
    },
    tasks,
    sessions,
    habits,
    goals,
    notes,
    achievements,
    blockedWebsites,
    dailyStatistics,
  };
}

function buildOfflineStudyFallback(
  mode: string,
  language: 'en' | 'bn',
  prompt: string,
  snapshot: ReturnType<typeof getWorkspaceSnapshot>
): string {
  const pendingHigh = snapshot.tasks.filter((t) => !t.completed && t.priority === 'High');
  const todayStr = isoDateOffset(0);
  const todayStat = snapshot.dailyStatistics.find((s) => s.date === todayStr);
  const focusMins = todayStat?.focusMinutes ?? 0;

  if (language === 'bn') {
    return [
      `অফলাইন স্টাডি গাইড (${mode.toUpperCase()}):`,
      '',
      `আপনার প্রশ্ন/বিষয়: "${prompt}"`,
      '',
      '১. অগ্রাধিকার ভিত্তিক পরামর্শ:',
      pendingHigh.length > 0
        ? `• আপনার ${pendingHigh.length}টি উচ্চ-অগ্রাধিকার (High Priority) কাজ বাকি আছে — প্রথমে "${pendingHigh[0].title}" দিয়ে ২৫ মিনিটের একটি Pomodoro সেশন শুরু করুন।`
        : '• আপনার কোনো জরুরি কাজ বাকি নেই। পরবর্তী অধ্যয়নের বিষয়ের জন্য ২৫ মিনিটের ফোকাস ব্লক নির্ধারণ করুন।',
      `• আজকের সম্পন্ন ফোকাস সময়: ${focusMins} মিনিট। প্রতি ৪টি সেশনের পর ১৫ মিনিটের দীর্ঘ বিরতি নিন।`,
      '',
      '২. কার্যকর অধ্যয়ন কৌশল (Active Recall & Spaced Repetition):',
      '• বিষয়টি নিজের ভাষায় খাতায় বা Notes মডিউলে সংক্ষেপে লিখুন।',
      '• কঠিন অংশগুলো ছোট ছোট ২৫ মিনিটের অংশে ভাগ করুন এবং Deep Focus Mode চালু রাখুন।',
      '• ১, ৩ এবং ৭ দিনের ব্যবধানে পুনরায় রিভিশন দিন।',
    ].join('\n');
  }

  return [
    `Structured Study Guidance (${mode}):`,
    '',
    `Topic / Request: "${prompt}"`,
    '',
    '1. Immediate Priority Action:',
    pendingHigh.length > 0
      ? `- You currently have ${pendingHigh.length} high-priority task(s) pending. Start a 25-minute Pomodoro block on "${pendingHigh[0].title}" (due ${pendingHigh[0].deadline}).`
      : '- All high-priority tasks are clear. Dedicate your next 25-minute Pomodoro session to conceptual practice and active recall.',
    `- Today's logged focus time: ${focusMins} minutes. Remember to take a 5-minute eye-rest break after each block and a 15-minute recovery break after 4 sessions.`,
    '',
    '2. Recommended Study & Revision Method:',
    '- Break complex concepts into three steps: Core Definition -> Worked Example -> Edge-Case Verification.',
    '- Summarize what you learned in the Notes & Journal module without looking at reference material (Feynman Technique).',
    '- Schedule spaced revision checkpoints at +24 hours, +3 days, and +7 days on the Study Calendar.',
  ].join('\n');
}

async function startServer(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL;
  if (databaseUrl) {
    postgresPool = new Pool({ connectionString: databaseUrl, max: 1 });
    await postgresPool.query(`
      CREATE TABLE IF NOT EXISTS focusflow_state (
        state_key TEXT PRIMARY KEY,
        payload BYTEA NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
  }

  defaultDatabaseContext = await initializeDatabase();
  sqlModule ??= await initSqlJs({
    locateFile: (file: string) => path.resolve(process.cwd(), 'node_modules/sql.js/dist', file),
  });
  const savedAuthDatabase = await loadDatabaseBytes('auth', AUTH_DB_PATH);
  authDatabase = savedAuthDatabase
    ? new sqlModule.Database(savedAuthDatabase)
    : new sqlModule.Database();
  authDatabase.run(`
    CREATE TABLE IF NOT EXISTS AuthAccounts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      university TEXT NOT NULL DEFAULT '',
      program TEXT NOT NULL DEFAULT '',
      password_salt TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS AuthSessions (
      token_hash TEXT PRIMARY KEY,
      account_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      FOREIGN KEY(account_id) REFERENCES AuthAccounts(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS AuthSessions_account_id_idx ON AuthSessions(account_id);
  `);
  await persistAuthDatabase();

  const app = express();
  app.get('/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });
  const allowedOrigins = new Set(
    (process.env.CORS_ORIGINS ?? 'http://localhost:5173,http://localhost:3000')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean)
  );
  app.use((req: Request, res: Response, next: NextFunction) => {
    const origin = req.headers.origin;
    if (origin && allowedOrigins.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      res.setHeader('Vary', 'Origin');
    }
    if (req.method === 'OPTIONS') {
      res.sendStatus(origin && allowedOrigins.has(origin) ? 204 : 403);
      return;
    }
    next();
  });
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/auth/me', (req: Request, res: Response) => {
    const account = getSessionAccount(req);
    if (!account) {
      res.json({ user: null });
      return;
    }
    res.json({ user: { name: account.name, email: account.email } });
  });

  app.post('/api/auth/register', async (req: Request, res: Response) => {
    const name = String(req.body?.name ?? '').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    const university = String(req.body?.university ?? '').trim().slice(0, 120);
    const program = String(req.body?.program ?? '').trim().slice(0, 120);

    if (name.length < 2 || name.length > 80) {
      res.status(400).json({ error: 'Name must be between 2 and 80 characters.' });
      return;
    }
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Enter a valid email address.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }
    if (
      queryAuthOne<{ id: number }>('SELECT id FROM AuthAccounts WHERE email = ?', [email])
    ) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    try {
      const salt = randomBytes(16).toString('hex');
      const passwordHash = await derivePasswordHash(password, salt);
      executeAuth(
        `INSERT INTO AuthAccounts
         (name, email, university, program, password_salt, password_hash, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          name,
          email,
          university,
          program,
          salt,
          passwordHash.toString('hex'),
          new Date().toISOString(),
        ]
      );
      const account = queryAuthOne<AccountProfile>(
        'SELECT id, name, email, university, program FROM AuthAccounts WHERE email = ?',
        [email]
      );
      if (!account) throw new Error('Registered account could not be loaded.');
      await persistAuthDatabase();

      const context = await getAccountDatabase(account);
      accountDatabaseContexts.set(account.id, context);
      const sessionToken = await createSession(account.id, res);
      res.status(201).json({
        user: { name: account.name, email: account.email },
        sessionToken,
      });
    } catch (error) {
      console.error('Account registration failed:', error);
      res.status(500).json({ error: 'Could not create your account. Please try again.' });
    }
  });

  app.post('/api/auth/login', async (req: Request, res: Response) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    const account = queryAuthOne<
      AccountProfile & { password_salt: string; password_hash: string }
    >(
      `SELECT id, name, email, university, program, password_salt, password_hash
       FROM AuthAccounts WHERE email = ?`,
      [email]
    );

    if (!account || password.length > 128) {
      res.status(401).json({ error: 'Email or password is incorrect.' });
      return;
    }

    try {
      const passwordHash = await derivePasswordHash(password, account.password_salt);
      const savedHash = Buffer.from(account.password_hash, 'hex');
      if (savedHash.length !== passwordHash.length || !timingSafeEqual(savedHash, passwordHash)) {
        res.status(401).json({ error: 'Email or password is incorrect.' });
        return;
      }

      const context = await getAccountDatabase(account);
      accountDatabaseContexts.set(account.id, context);
      const sessionToken = await createSession(account.id, res);
      res.json({ user: { name: account.name, email: account.email }, sessionToken });
    } catch (error) {
      console.error('Account login failed:', error);
      res.status(500).json({ error: 'Could not log in. Please try again.' });
    }
  });

  app.post(
    '/api/auth/logout',
    asyncRoute(async (req, res) => {
      const authorization = req.headers.authorization;
      const bearerToken =
        authorization?.startsWith('Bearer ') === true
          ? authorization.slice('Bearer '.length)
          : null;
      const token = bearerToken ?? readCookie(req, SESSION_COOKIE);
      if (token) {
        executeAuth('DELETE FROM AuthSessions WHERE token_hash = ?', [hashSessionToken(token)]);
        await persistAuthDatabase();
      }
      clearSessionCookie(res);
      res.json({ ok: true });
    })
  );

  app.use('/api', async (req: Request, res: Response, next: NextFunction) => {
    const account = getSessionAccount(req);
    if (!account) {
      res.status(401).json({ error: 'Please log in to continue.' });
      return;
    }

    try {
      const context = await getAccountDatabase(account);
      databaseContext.run(context, () => next());
    } catch (error) {
      console.error('Could not open account workspace:', error);
      res.status(500).json({ error: 'Could not open your workspace.' });
    }
  });

  app.get('/api/windows/status', async (_req: Request, res: Response) => {
    try {
      res.json(await getWindowsCompanionStatus());
    } catch (error) {
      res.json({
        available: false,
        elevated: false,
        activeSessions: [],
        notificationSuppression: 'unsupported',
        limitation:
          error instanceof Error
            ? error.message
            : 'Start the optional Windows companion to inspect Firewall status.',
      } satisfies WindowsCompanionStatus);
    }
  });

  app.post('/api/windows/companion/start', async (_req: Request, res: Response) => {
    if (process.platform !== 'win32') {
      res.status(501).json({ error: 'The Windows Firewall companion is available only on Windows.' });
      return;
    }
    try {
      res.json(await getWindowsCompanionStatus());
      return;
    } catch {
      // Start only after the user explicitly requests the Windows companion.
    }

    if (!fs.existsSync(WINDOWS_COMPANION_SCRIPT)) {
      res.status(503).json({ error: 'The Windows companion script is missing from this project.' });
      return;
    }

    try {
      const identity = spawnSync('whoami.exe', ['/user', '/fo', 'csv', '/nh'], {
        encoding: 'utf8',
        windowsHide: true,
      });
      const clientSid = identity.stdout.match(/S-\d-\d+(?:-\d+)+/i)?.[0];
      if (identity.error || identity.status !== 0 || !clientSid) {
        throw new Error('Could not securely determine the current Windows user SID.');
      }
      let launcherOutput = '';
      const processHandle = spawn(
        'powershell.exe',
        [
          '-NoProfile',
          '-NoLogo',
          '-File',
          WINDOWS_COMPANION_SCRIPT,
          '-Listen',
          '-ClientSid',
          clientSid,
        ],
        { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: false }
      );
      processHandle.once('error', (error) => {
        launcherOutput += error.message;
        console.error('Could not launch the Windows Firewall companion:', error);
      });
      processHandle.stdout?.on('data', (chunk: Buffer) => {
        launcherOutput += chunk.toString();
      });
      processHandle.stderr?.on('data', (chunk: Buffer) => {
        launcherOutput += chunk.toString();
      });

      const deadline = Date.now() + 30000;
      while (Date.now() < deadline) {
        await new Promise((resolve) => setTimeout(resolve, 300));
        try {
          res.json(await getWindowsCompanionStatus());
          return;
        } catch {
          // Wait briefly for the explicit Windows elevation prompt and companion startup.
        }
        if (processHandle.exitCode !== null && processHandle.exitCode !== 0) {
          break;
        }
      }
      res.status(503).json({
        error: launcherOutput.trim()
          ? `The Windows companion did not start: ${launcherOutput.trim().slice(-1200)}`
          : 'The Windows companion did not connect within 30 seconds. If a Windows permission prompt appeared, approve it; otherwise check PowerShell policy and try again. Focus Flow does not bypass that policy.',
      });
    } catch (error) {
      console.error('Windows Firewall companion startup failed:', error);
      res.status(503).json({
        error: error instanceof Error ? error.message : 'Could not start the Windows companion.',
      });
    }
  });

  app.get('/api/windows/apps', async (_req: Request, res: Response) => {
    try {
      const response = await requestWindowsCompanion<{
        applications: WindowsApplicationTarget[];
      }>({ command: 'apps' });
      res.json(response);
    } catch (error) {
      res.status(503).json({
        error:
          error instanceof Error
            ? error.message
            : 'Connect the Windows companion to discover supported desktop applications.',
      });
    }
  });

  app.post('/api/windows/restrictions/start', async (req: Request, res: Response) => {
    try {
      const applications = validateWindowsApplications(req.body?.applications);
      const durationSeconds = Number(req.body?.durationSeconds);
      if (!Number.isInteger(durationSeconds) || durationSeconds < 5 || durationSeconds > 10800) {
        res.status(400).json({ error: 'Focus duration must be between 5 seconds and 3 hours.' });
        return;
      }
      const sessionId = randomUUID();
      const expiresAt = new Date(Date.now() + durationSeconds * 1000).toISOString();
      const result = await requestWindowsCompanion<Record<string, unknown>>({
        command: 'start',
        sessionId,
        expiresAt,
        applications,
      });
      res.json({ ...result, sessionId });
    } catch (error) {
      res.status(503).json({
        error: error instanceof Error ? error.message : 'Could not activate app network restrictions.',
      });
    }
  });

  app.post('/api/windows/restrictions/restore', async (req: Request, res: Response) => {
    const sessionId = String(req.body?.sessionId ?? '');
    if (!/^[a-f0-9-]{36}$/.test(sessionId)) {
      res.status(400).json({ error: 'A valid Focus Flow restriction session is required.' });
      return;
    }
    try {
      res.json(
        await requestWindowsCompanion<{ active: boolean; restoredRules: number; sessionId: string }>({
          command: 'restore',
          sessionId,
        })
      );
    } catch (error) {
      res.status(503).json({
        error:
          error instanceof Error
            ? error.message
            : 'The companion could not restore Firewall rules; the scheduled recovery task remains active.',
      });
    }
  });

  app.get('/api/bootstrap', (_req: Request, res: Response) => {
    res.json(getWorkspaceSnapshot());
  });

  app.post('/api/tasks', asyncRoute(async (req, res) => {
    const { title, description = '', priority = 'Medium', category = 'General', deadline } = req.body;
    if (!title || String(title).trim().length === 0) {
      res.status(400).json({ error: 'Task title is required.' });
      return;
    }
    const nowIso = new Date().toISOString();
    const due = deadline || isoDateOffset(1);
    await runInTransaction(() => {
      execPrepared(
        `INSERT INTO Tasks (user_id, title, description, priority, category, deadline, completed, completed_at, linked_sessions, created_at)
         VALUES (1, ?, ?, ?, ?, ?, 0, NULL, 0, ?)`,
        [String(title).trim(), String(description).trim(), priority, String(category).trim(), due, nowIso]
      );
    });
    res.json(getWorkspaceSnapshot());
  }));

  app.put('/api/tasks/:id', asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    const existing = queryOne<Record<string, unknown>>('SELECT * FROM Tasks WHERE id = ?', [id]);
    if (!existing) {
      res.status(404).json({ error: 'Task not found.' });
      return;
    }
    const title = req.body.title !== undefined ? String(req.body.title).trim() : String(existing.title);
    const description =
      req.body.description !== undefined ? String(req.body.description) : String(existing.description);
    const priority = req.body.priority !== undefined ? String(req.body.priority) : String(existing.priority);
    const category = req.body.category !== undefined ? String(req.body.category) : String(existing.category);
    const deadline = req.body.deadline !== undefined ? String(req.body.deadline) : String(existing.deadline);
    const wasCompleted = Number(existing.completed) === 1;
    const completed = req.body.completed !== undefined ? Boolean(req.body.completed) : wasCompleted;
    const nowIso = new Date().toISOString();
    const completedAt = completed ? (wasCompleted ? existing.completed_at : nowIso) : null;

    await runInTransaction(() => {
      execPrepared(
        `UPDATE Tasks
         SET title = ?, description = ?, priority = ?, category = ?, deadline = ?, completed = ?, completed_at = ?
         WHERE id = ?`,
        [title, description, priority, category, deadline, completed ? 1 : 0, completedAt, id]
      );

      if (!wasCompleted && completed) {
        const today = isoDateOffset(0);
        const stat = queryOne<Record<string, unknown>>(
          'SELECT * FROM DailyStatistics WHERE date = ?',
          [today]
        );
        const mins = Number(stat?.focus_minutes ?? 0);
        const tasksCount = Number(stat?.completed_tasks ?? 0) + 1;
        const pomos = Number(stat?.pomodoro_count ?? 0);
        const interrupted = Number(stat?.interrupted_sessions ?? 0);
        const score = computeProductivityScore(mins, tasksCount, pomos, interrupted);
        execPrepared(
          `INSERT INTO DailyStatistics (date, focus_minutes, completed_tasks, pomodoro_count, interrupted_sessions, productivity_score)
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(date) DO UPDATE SET completed_tasks = excluded.completed_tasks, productivity_score = excluded.productivity_score`,
          [today, mins, tasksCount, pomos, interrupted, score]
        );
      }

      evaluateAchievements();
    });

    res.json(getWorkspaceSnapshot());
  }));

  app.delete('/api/tasks/:id', asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    await runInTransaction(() => {
      execPrepared('DELETE FROM Tasks WHERE id = ?', [id]);
    });
    res.json(getWorkspaceSnapshot());
  }));

  app.post('/api/sessions', asyncRoute(async (req, res) => {
    const {
      taskId = null,
      sessionType = 'focus',
      plannedMinutes = 25,
      actualMinutes = 25,
      status = 'completed',
      startedAt,
      endedAt,
      notes = '',
    } = req.body;

    const endIso = endedAt || new Date().toISOString();
    const startIso =
      startedAt || new Date(Date.now() - Number(actualMinutes) * 60 * 1000).toISOString();
    const today = isoDateOffset(0);
    const mins = Math.max(1, Math.round(Number(actualMinutes)));
    const isFocus = sessionType === 'focus' || sessionType === 'deep_focus';

    await runInTransaction(() => {
      execPrepared(
        `INSERT INTO Sessions (user_id, task_id, session_type, planned_minutes, actual_minutes, status, started_at, ended_at, notes)
         VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [taskId ? Number(taskId) : null, sessionType, Number(plannedMinutes), mins, status, startIso, endIso, String(notes)]
      );

      if (taskId && status === 'completed' && isFocus) {
        execPrepared('UPDATE Tasks SET linked_sessions = linked_sessions + 1 WHERE id = ?', [
          Number(taskId),
        ]);
      }

      if (isFocus) {
        const stat = queryOne<Record<string, unknown>>(
          'SELECT * FROM DailyStatistics WHERE date = ?',
          [today]
        );
        const nextMins = Number(stat?.focus_minutes ?? 0) + (status === 'completed' ? mins : 0);
        const tasksCount = Number(stat?.completed_tasks ?? 0);
        const nextPomos = Number(stat?.pomodoro_count ?? 0) + (status === 'completed' ? 1 : 0);
        const nextInterrupted =
          Number(stat?.interrupted_sessions ?? 0) + (status === 'interrupted' ? 1 : 0);
        const score = computeProductivityScore(nextMins, tasksCount, nextPomos, nextInterrupted);

        execPrepared(
          `INSERT INTO DailyStatistics (date, focus_minutes, completed_tasks, pomodoro_count, interrupted_sessions, productivity_score)
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(date) DO UPDATE SET
             focus_minutes = excluded.focus_minutes,
             pomodoro_count = excluded.pomodoro_count,
             interrupted_sessions = excluded.interrupted_sessions,
             productivity_score = excluded.productivity_score`,
          [today, nextMins, tasksCount, nextPomos, nextInterrupted, score]
        );

        if (status === 'completed') {
          const addedHours = Number((mins / 60).toFixed(2));
          const activeGoals = queryAll<{ id: number; target_hours: number; logged_hours: number }>(
            'SELECT id, target_hours, logged_hours FROM Goals WHERE completed = 0'
          );
          for (const g of activeGoals) {
            const updatedHours = Number((g.logged_hours + addedHours).toFixed(2));
            const done = updatedHours >= g.target_hours ? 1 : 0;
            execPrepared('UPDATE Goals SET logged_hours = ?, completed = ? WHERE id = ?', [
              updatedHours,
              done,
              g.id,
            ]);
          }
        }
      }

      evaluateAchievements();
    });

    res.json(getWorkspaceSnapshot());
  }));

  app.post('/api/habits', asyncRoute(async (req, res) => {
    const { title, category = 'Academic', targetDaysPerWeek = 5 } = req.body;
    if (!title || String(title).trim().length === 0) {
      res.status(400).json({ error: 'Habit title is required.' });
      return;
    }
    const nowIso = new Date().toISOString();
    await runInTransaction(() => {
      execPrepared(
        `INSERT INTO Habits (user_id, title, category, target_days_per_week, streak, completed_dates_json, created_at)
         VALUES (1, ?, ?, ?, 0, '[]', ?)`,
        [String(title).trim(), String(category).trim(), Number(targetDaysPerWeek), nowIso]
      );
    });
    res.json(getWorkspaceSnapshot());
  }));

  app.put('/api/habits/:id', asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    const existing = queryOne<Record<string, unknown>>('SELECT * FROM Habits WHERE id = ?', [id]);
    if (!existing) {
      res.status(404).json({ error: 'Habit not found.' });
      return;
    }
    const title = req.body.title !== undefined ? String(req.body.title).trim() : String(existing.title);
    const category = req.body.category !== undefined ? String(req.body.category) : String(existing.category);
    const targetDays =
      req.body.targetDaysPerWeek !== undefined
        ? Number(req.body.targetDaysPerWeek)
        : Number(existing.target_days_per_week);

    await runInTransaction(() => {
      execPrepared(
        'UPDATE Habits SET title = ?, category = ?, target_days_per_week = ? WHERE id = ?',
        [title, category, targetDays, id]
      );
    });
    res.json(getWorkspaceSnapshot());
  }));

  app.post('/api/habits/:id/toggle', asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    const dateStr = String(req.body.date || isoDateOffset(0));
    const existing = queryOne<Record<string, unknown>>('SELECT * FROM Habits WHERE id = ?', [id]);
    if (!existing) {
      res.status(404).json({ error: 'Habit not found.' });
      return;
    }

    const dates: string[] = JSON.parse(String(existing.completed_dates_json || '[]'));
    const nextDates = dates.includes(dateStr)
      ? dates.filter((d) => d !== dateStr)
      : [...dates, dateStr].sort();

    const dateSet = new Set(nextDates);
    let streak = 0;
    let cursor = dateSet.has(isoDateOffset(0)) ? 0 : dateSet.has(isoDateOffset(-1)) ? -1 : null;
    if (cursor !== null) {
      while (dateSet.has(isoDateOffset(cursor))) {
        streak += 1;
        cursor -= 1;
      }
    }

    await runInTransaction(() => {
      execPrepared(
        'UPDATE Habits SET completed_dates_json = ?, streak = ? WHERE id = ?',
        [JSON.stringify(nextDates), streak, id]
      );
    });
    res.json(getWorkspaceSnapshot());
  }));

  app.delete('/api/habits/:id', asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    await runInTransaction(() => {
      execPrepared('DELETE FROM Habits WHERE id = ?', [id]);
    });
    res.json(getWorkspaceSnapshot());
  }));

  app.post('/api/goals', asyncRoute(async (req, res) => {
    const { title, period = 'Weekly', targetHours = 10, deadline } = req.body;
    if (!title || String(title).trim().length === 0) {
      res.status(400).json({ error: 'Goal title is required.' });
      return;
    }
    const nowIso = new Date().toISOString();
    const due = deadline || isoDateOffset(7);
    await runInTransaction(() => {
      execPrepared(
        `INSERT INTO Goals (user_id, title, period, target_hours, logged_hours, deadline, completed, created_at)
         VALUES (1, ?, ?, ?, 0, ?, 0, ?)`,
        [String(title).trim(), period, Number(targetHours), due, nowIso]
      );
    });
    res.json(getWorkspaceSnapshot());
  }));

  app.put('/api/goals/:id', asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    const existing = queryOne<Record<string, unknown>>('SELECT * FROM Goals WHERE id = ?', [id]);
    if (!existing) {
      res.status(404).json({ error: 'Goal not found.' });
      return;
    }
    const loggedHours =
      req.body.loggedHours !== undefined
        ? Math.max(0, Number(req.body.loggedHours))
        : Number(existing.logged_hours);
    const targetHours =
      req.body.targetHours !== undefined
        ? Math.max(0.5, Number(req.body.targetHours))
        : Number(existing.target_hours);
    const completed = loggedHours >= targetHours ? 1 : 0;

    await runInTransaction(() => {
      execPrepared(
        'UPDATE Goals SET logged_hours = ?, target_hours = ?, completed = ? WHERE id = ?',
        [loggedHours, targetHours, completed, id]
      );
    });
    res.json(getWorkspaceSnapshot());
  }));

  app.delete('/api/goals/:id', asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    await runInTransaction(() => {
      execPrepared('DELETE FROM Goals WHERE id = ?', [id]);
    });
    res.json(getWorkspaceSnapshot());
  }));

  app.post('/api/notes', asyncRoute(async (req, res) => {
    const { title, content = '', entryType = 'note', mood = 'Focused', tags = '' } = req.body;
    if (!title || String(title).trim().length === 0) {
      res.status(400).json({ error: 'Note title is required.' });
      return;
    }
    const nowIso = new Date().toISOString();
    await runInTransaction(() => {
      execPrepared(
        `INSERT INTO Notes (user_id, title, content, entry_type, mood, tags, updated_at, created_at)
         VALUES (1, ?, ?, ?, ?, ?, ?, ?)`,
        [
          String(title).trim(),
          String(content),
          entryType === 'journal' ? 'journal' : 'note',
          String(mood),
          String(tags),
          nowIso,
          nowIso,
        ]
      );
    });
    res.json(getWorkspaceSnapshot());
  }));

  app.put('/api/notes/:id', asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    const existing = queryOne<Record<string, unknown>>('SELECT * FROM Notes WHERE id = ?', [id]);
    if (!existing) {
      res.status(404).json({ error: 'Note not found.' });
      return;
    }
    const nowIso = new Date().toISOString();
    const title = req.body.title !== undefined ? String(req.body.title).trim() : String(existing.title);
    const content = req.body.content !== undefined ? String(req.body.content) : String(existing.content);
    const mood = req.body.mood !== undefined ? String(req.body.mood) : String(existing.mood);
    const tags = req.body.tags !== undefined ? String(req.body.tags) : String(existing.tags);

    await runInTransaction(() => {
      execPrepared(
        'UPDATE Notes SET title = ?, content = ?, mood = ?, tags = ?, updated_at = ? WHERE id = ?',
        [title, content, mood, tags, nowIso, id]
      );
    });
    res.json(getWorkspaceSnapshot());
  }));

  app.delete('/api/notes/:id', asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    await runInTransaction(() => {
      execPrepared('DELETE FROM Notes WHERE id = ?', [id]);
    });
    res.json(getWorkspaceSnapshot());
  }));

  app.post('/api/blocker/sites', asyncRoute(async (req, res) => {
    const {
      domain,
      category = 'Custom',
      profiles = ['Study Mode', 'Exam Mode', 'Custom Mode'],
    } = req.body;
    const cleaned = String(domain || '')
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .split('/')[0];

    const validDomain =
      /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(
        cleaned
      );
    if (!validDomain) {
      res.status(400).json({ error: 'Please provide a valid domain such as example.com.' });
      return;
    }

    const nowIso = new Date().toISOString();
    await runInTransaction(() => {
      execPrepared(
        `INSERT INTO BlockedWebsites (domain, category, profiles_json, enabled, created_at)
         VALUES (?, ?, ?, 1, ?)
         ON CONFLICT(domain) DO UPDATE SET enabled = 1, profiles_json = excluded.profiles_json`,
        [cleaned, String(category), JSON.stringify(profiles), nowIso]
      );
    });

    res.json(getWorkspaceSnapshot());
  }));

  app.put('/api/blocker/sites/:id', asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    const existing = queryOne<Record<string, unknown>>(
      'SELECT * FROM BlockedWebsites WHERE id = ?',
      [id]
    );
    if (!existing) {
      res.status(404).json({ error: 'Blocked domain not found.' });
      return;
    }
    const enabled =
      req.body.enabled !== undefined ? (req.body.enabled ? 1 : 0) : Number(existing.enabled);
    const profiles =
      req.body.profiles !== undefined
        ? JSON.stringify(req.body.profiles)
        : String(existing.profiles_json);

    await runInTransaction(() => {
      execPrepared('UPDATE BlockedWebsites SET enabled = ?, profiles_json = ? WHERE id = ?', [
        enabled,
        profiles,
        id,
      ]);
    });
    res.json(getWorkspaceSnapshot());
  }));

  app.delete('/api/blocker/sites/:id', asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    await runInTransaction(() => {
      execPrepared('DELETE FROM BlockedWebsites WHERE id = ?', [id]);
    });
    res.json(getWorkspaceSnapshot());
  }));

  app.post('/api/blocker/restore', asyncRoute(async (_req, res) => {
    const nowIso = new Date().toISOString();
    await runInTransaction(() => {
      execPrepared('UPDATE BlockedWebsites SET enabled = 0');
      execPrepared(
        `INSERT INTO Settings (key, value, updated_at) VALUES ('blockerActive', 'false', ?)
         ON CONFLICT(key) DO UPDATE SET value = 'false', updated_at = excluded.updated_at`,
        [nowIso]
      );
    });
    res.json(getWorkspaceSnapshot());
  }));

  app.put('/api/settings', asyncRoute(async (req, res) => {
    const updates = { ...(req.body as Record<string, unknown>) };
    const allowedKeys = new Set([
      'theme',
      'focusMinutes',
      'shortBreakMinutes',
      'longBreakMinutes',
      'sessionsBeforeLongBreak',
      'autoTransition',
      'notificationsEnabled',
      'breakReminders',
      'deadlineReminders',
      'autoPauseMusic',
      'defaultVolume',
      'autoStartMusic',
      'shuffleMusic',
      'selectedWindowsApps',
      'activeBlockerProfile',
      'blockerActive',
      'language',
    ]);
    if (Object.hasOwn(updates, 'selectedWindowsApps')) {
      try {
        const targets = validateWindowsApplications(
          typeof updates.selectedWindowsApps === 'string'
            ? JSON.parse(updates.selectedWindowsApps)
            : updates.selectedWindowsApps
        );
        updates.selectedWindowsApps = JSON.stringify(targets);
      } catch (error) {
        res.status(400).json({
          error: error instanceof Error ? error.message : 'Invalid selected application list.',
        });
        return;
      }
    }
    const nowIso = new Date().toISOString();

    await runInTransaction(() => {
      for (const [key, val] of Object.entries(updates)) {
        if (!allowedKeys.has(key)) continue;
        execPrepared(
          `INSERT INTO Settings (key, value, updated_at) VALUES (?, ?, ?)
           ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
          [key, String(val), nowIso]
        );
      }
    });

    res.json(getWorkspaceSnapshot());
  }));

  app.get('/api/backup/export', (_req: Request, res: Response) => {
    res.json({
      exportedAt: new Date().toISOString(),
      database: 'focusflow.db',
      snapshot: getWorkspaceSnapshot(),
    });
  });

  app.post('/api/backup/import', asyncRoute(async (req, res) => {
    const incoming = req.body?.snapshot;
    if (!incoming || !Array.isArray(incoming.tasks)) {
      res.status(400).json({ error: 'Invalid Focus Flow backup file format.' });
      return;
    }

    const nowIso = new Date().toISOString();
    await runInTransaction(() => {
      currentDatabase().run('DELETE FROM Tasks;');
      for (const t of incoming.tasks) {
        execPrepared(
          `INSERT INTO Tasks (user_id, title, description, priority, category, deadline, completed, completed_at, linked_sessions, created_at)
           VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            String(t.title),
            String(t.description || ''),
            String(t.priority || 'Medium'),
            String(t.category || 'General'),
            String(t.deadline || isoDateOffset(1)),
            t.completed ? 1 : 0,
            t.completedAt || null,
            Number(t.linkedSessions || 0),
            String(t.createdAt || nowIso),
          ]
        );
      }

      if (Array.isArray(incoming.notes)) {
        currentDatabase().run('DELETE FROM Notes;');
        for (const n of incoming.notes) {
          execPrepared(
            `INSERT INTO Notes (user_id, title, content, entry_type, mood, tags, updated_at, created_at)
             VALUES (1, ?, ?, ?, ?, ?, ?, ?)`,
            [
              String(n.title),
              String(n.content || ''),
              n.entryType === 'journal' ? 'journal' : 'note',
              String(n.mood || 'Focused'),
              String(n.tags || ''),
              String(n.updatedAt || nowIso),
              String(n.createdAt || nowIso),
            ]
          );
        }
      }

      evaluateAchievements();
    });

    res.json(getWorkspaceSnapshot());
  }));

  app.post('/api/assistant/ask', async (req: Request, res: Response) => {
    const { prompt = '', mode = 'ask', language = 'en' } = req.body as {
      prompt?: string;
      mode?: string;
      language?: 'en' | 'bn';
    };

    const trimmedPrompt = String(prompt).trim();
    if (!trimmedPrompt) {
      res.status(400).json({ error: 'Please enter a study question or topic.' });
      return;
    }

    const snapshot = getWorkspaceSnapshot();
    const pendingTasksSummary = snapshot.tasks
      .filter((t) => !t.completed)
      .slice(0, 6)
      .map((t) => `- [${t.priority}] ${t.title} (${t.category}, due ${t.deadline})`)
      .join('\n');

    const recentFocusMinutes = snapshot.dailyStatistics
      .slice(-7)
      .reduce((acc, d) => acc + d.focusMinutes, 0);

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.json({
        reply: buildOfflineStudyFallback(mode, language === 'bn' ? 'bn' : 'en', trimmedPrompt, snapshot),
        offlineFallback: true,
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const langInstruction =
        language === 'bn'
          ? 'Respond clearly and naturally in Bengali (বাংলা), keeping technical computer science or mathematical terms in English alongside Bengali explanations when helpful.'
          : 'Respond clearly and concisely in structured English.';

      const systemInstruction = [
        'You are the Focus Flow Academic Study Coach and Digital Wellness Advisor for university students.',
        langInstruction,
        `Current Coaching Action Mode: ${mode}.`,
        'Ground your guidance in practical study science (Pomodoro pacing, active recall, spaced repetition, cognitive load management, and healthy breaks).',
        'Keep responses structured with numbered steps or concise bullet points under 320 words.',
        'Student Live Context:',
        `Weekly Focus Time: ${recentFocusMinutes} minutes across the last 7 days.`,
        `Pending Tasks:\n${pendingTasksSummary || 'No pending tasks.'}`,
      ].join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: trimmedPrompt,
        config: {
          systemInstruction,
        },
      });

      const textOutput = response.text;
      if (!textOutput) {
        res.json({
          reply: buildOfflineStudyFallback(mode, language === 'bn' ? 'bn' : 'en', trimmedPrompt, snapshot),
          offlineFallback: true,
        });
        return;
      }

      res.json({
        reply: textOutput,
        offlineFallback: false,
      });
    } catch (error) {
      const errMessage = error instanceof Error ? error.message : 'Service temporarily unavailable';
      res.json({
        reply: buildOfflineStudyFallback(mode, language === 'bn' ? 'bn' : 'en', trimmedPrompt, snapshot),
        offlineFallback: true,
        notice: errMessage,
      });
    }
  });

  app.use((error: unknown, req: Request, res: Response, next: NextFunction) => {
    console.error(`Request failed for ${req.method} ${req.path}:`, error);
    if (res.headersSent) {
      next(error);
      return;
    }
    res.status(500).json({ error: 'Request could not be completed. Please try again.' });
  });

  // Direct Download Endpoint for Project ZIP
  app.get('/download-project-zip', (_req: Request, res: Response) => {
    const zipPath = path.resolve(process.cwd(), 'public', 'FOCUS-FLOW-Complete-Project.zip');
    if (fs.existsSync(zipPath)) {
      res.download(zipPath, 'FOCUS-FLOW-Complete-Project.zip');
    } else {
      res.status(404).send('ZIP file not found. Please regenerate.');
    }
  });

  app.get('/FOCUS-FLOW-Complete-Project.zip', (_req: Request, res: Response) => {
    const zipPath = path.resolve(process.cwd(), 'public', 'FOCUS-FLOW-Complete-Project.zip');
    if (fs.existsSync(zipPath)) {
      res.download(zipPath, 'FOCUS-FLOW-Complete-Project.zip');
    } else {
      res.status(404).send('ZIP file not found.');
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Focus Flow server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Focus Flow server:', err);
  process.exit(1);
});
