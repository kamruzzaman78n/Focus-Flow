import os
import sqlite3
import json
from datetime import datetime, timedelta

DB_NAME = os.environ.get("FOCUS_FLOW_DB", "focusflow.db")

def get_db_connection():
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn

def init_db():
    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.executescript("""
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
    """)

    # Seed default user if not exists
    cursor.execute("SELECT id FROM Users LIMIT 1")
    user = cursor.fetchone()
    if not user:
        now_iso = datetime.utcnow().isoformat() + "Z"
        cursor.execute("""
            INSERT INTO Users (name, email, university, program, created_at)
            VALUES (?, ?, ?, ?, ?)
        """, (
            'Anika Rahman',
            'anika.rahman@cse.university.edu',
            'Department of Computer Science & Engineering',
            'BSc in Software Development (Final Year)',
            now_iso
        ))

        default_settings = {
            'theme': 'dark',
            'focusMinutes': '25',
            'shortBreakMinutes': '5',
            'longBreakMinutes': '15',
            'sessionsBeforeLongBreak': '4',
            'autoTransition': 'true',
            'notificationsEnabled': 'true',
            'breakReminders': 'true',
            'deadlineReminders': 'true',
            'autoPauseMusic': 'true',
            'defaultVolume': '65',
            'activeBlockerProfile': 'Study Mode',
            'blockerActive': 'false',
            'language': 'en'
        }
        for k, v in default_settings.items():
            cursor.execute("INSERT OR REPLACE INTO Settings (key, value, updated_at) VALUES (?, ?, ?)", (k, v, now_iso))

        # Seed achievements
        achievements = [
            ('FIRST_FOCUS', 'First Focus Session', 'Complete your very first uninterrupted Pomodoro or Deep Focus session.', 'sessions', 1),
            ('FIVE_SESSIONS', 'Five Focus Sessions', 'Complete 5 verified focus sessions stored in SQLite.', 'sessions', 5),
            ('TEN_TASKS', 'Ten Completed Tasks', 'Finish 10 academic or project tasks in the Task Manager.', 'tasks', 10),
            ('STREAK_3', 'Three-Day Study Streak', 'Maintain active daily focus sessions across 3 consecutive days.', 'streak', 3),
            ('STREAK_7', 'Seven-Day Study Streak', 'Maintain active daily focus sessions across 7 consecutive days.', 'streak', 7),
            ('TEN_HOURS', 'Ten Hours of Focus', 'Accumulate at least 10 total hours of completed focus time.', 'focus_hours', 10)
        ]
        for ach in achievements:
            cursor.execute("""
                INSERT OR IGNORE INTO Achievements (code, title, description, threshold_type, threshold_value, unlocked)
                VALUES (?, ?, ?, ?, ?, 0)
            """, ach)

        # Seed initial blocked websites
        sites = [
            ('facebook.com', 'Social Media', json.dumps(['Study Mode', 'Exam Mode', 'Work Mode']), 1),
            ('youtube.com', 'Video Streaming', json.dumps(['Exam Mode', 'Custom Mode']), 1),
            ('instagram.com', 'Social Media', json.dumps(['Study Mode', 'Exam Mode', 'Work Mode']), 1),
            ('tiktok.com', 'Short-Form Video', json.dumps(['Study Mode', 'Exam Mode', 'Work Mode']), 1),
            ('reddit.com', 'Forums', json.dumps(['Exam Mode']), 1),
        ]
        for s in sites:
            cursor.execute("""
                INSERT OR IGNORE INTO BlockedWebsites (domain, category, profiles_json, enabled, created_at)
                VALUES (?, ?, ?, ?, ?)
            """, (s[0], s[1], s[2], s[3], now_iso))

    conn.commit()
    conn.close()

if __name__ == '__main__':
    init_db()
    print("Focus Flow SQLite database initialized successfully.")
