package com.focusflow.database;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.sql.Statement;

/**
 * Manages SQLite JDBC connections and initializes the 10-table Focus Flow schema.
 * Sensitive API keys are read from environment variables and never stored in plain text.
 */
public final class DatabaseManager {

    private static final String DB_URL = "jdbc:sqlite:focusflow.db";

    private DatabaseManager() {
    }

    public static Connection getConnection() throws SQLException {
        Connection connection = DriverManager.getConnection(DB_URL);
        try (Statement pragma = connection.createStatement()) {
            pragma.execute("PRAGMA foreign_keys = ON;");
        }
        return connection;
    }

    public static void initializeDatabase() {
        try (Connection conn = getConnection(); Statement stmt = conn.createStatement()) {
            conn.setAutoCommit(false);
            try {
                stmt.execute("""
                    CREATE TABLE IF NOT EXISTS Users (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        name TEXT NOT NULL,
                        email TEXT NOT NULL,
                        created_at TEXT NOT NULL
                    );
                """);

                stmt.execute("""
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
                """);

                stmt.execute("""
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
                """);

                stmt.execute("""
                    CREATE TABLE IF NOT EXISTS Settings (
                        key TEXT PRIMARY KEY,
                        value TEXT NOT NULL,
                        updated_at TEXT NOT NULL
                    );
                """);

                stmt.execute("""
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
                """);

                stmt.execute("""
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
                """);

                stmt.execute("""
                    CREATE TABLE IF NOT EXISTS Notes (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        user_id INTEGER NOT NULL DEFAULT 1,
                        title TEXT NOT NULL,
                        content TEXT NOT NULL,
                        entry_type TEXT NOT NULL CHECK(entry_type IN ('note', 'journal')),
                        updated_at TEXT NOT NULL,
                        created_at TEXT NOT NULL,
                        FOREIGN KEY(user_id) REFERENCES Users(id) ON DELETE CASCADE
                    );
                """);

                stmt.execute("""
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
                """);

                stmt.execute("""
                    CREATE TABLE IF NOT EXISTS BlockedWebsites (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        domain TEXT UNIQUE NOT NULL,
                        category TEXT NOT NULL,
                        profiles_json TEXT NOT NULL,
                        enabled INTEGER NOT NULL DEFAULT 1,
                        created_at TEXT NOT NULL
                    );
                """);

                stmt.execute("""
                    CREATE TABLE IF NOT EXISTS DailyStatistics (
                        date TEXT PRIMARY KEY,
                        focus_minutes INTEGER NOT NULL DEFAULT 0,
                        completed_tasks INTEGER NOT NULL DEFAULT 0,
                        pomodoro_count INTEGER NOT NULL DEFAULT 0,
                        interrupted_sessions INTEGER NOT NULL DEFAULT 0,
                        productivity_score INTEGER NOT NULL DEFAULT 0
                    );
                """);

                conn.commit();
            } catch (SQLException innerEx) {
                conn.rollback();
                throw innerEx;
            }
        } catch (SQLException ex) {
            System.err.println("Database initialization failed: " + ex.getMessage());
        }
    }
}
