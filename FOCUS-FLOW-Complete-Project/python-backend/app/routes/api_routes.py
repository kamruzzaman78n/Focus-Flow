from flask import Blueprint, request, jsonify
from app.models.database import get_db_connection
from app.services.assistant_service import ask_study_assistant
import json
from datetime import datetime

api_bp = Blueprint('api', __name__)

def get_snapshot():
    conn = get_db_connection()
    c = conn.cursor()

    c.execute("SELECT * FROM Users LIMIT 1")
    user_row = c.fetchone()
    user = dict(user_row) if user_row else {}

    c.execute("SELECT key, value FROM Settings")
    settings = {row['key']: row['value'] for row in c.fetchall()}

    c.execute("SELECT * FROM Tasks ORDER BY completed ASC, deadline ASC, id DESC")
    tasks = [dict(r) for r in c.fetchall()]

    c.execute("SELECT * FROM Sessions ORDER BY ended_at DESC LIMIT 50")
    sessions = [dict(r) for r in c.fetchall()]

    c.execute("SELECT * FROM Habits ORDER BY id ASC")
    habits = []
    for r in c.fetchall():
        d = dict(r)
        d['completedDates'] = json.loads(d.get('completed_dates_json') or '[]')
        habits.append(d)

    c.execute("SELECT * FROM Goals ORDER BY id ASC")
    goals = [dict(r) for r in c.fetchall()]

    c.execute("SELECT * FROM Notes ORDER BY updated_at DESC")
    notes = [dict(r) for r in c.fetchall()]

    c.execute("SELECT * FROM Achievements ORDER BY id ASC")
    achievements = [dict(r) for r in c.fetchall()]

    c.execute("SELECT * FROM BlockedWebsites ORDER BY domain ASC")
    blocked = []
    for r in c.fetchall():
        d = dict(r)
        d['profiles'] = json.loads(d.get('profiles_json') or '[]')
        blocked.append(d)

    c.execute("SELECT * FROM DailyStatistics ORDER BY date ASC LIMIT 30")
    stats = [dict(r) for r in c.fetchall()]

    conn.close()

    return {
        "user": user,
        "settings": {
            "theme": settings.get("theme", "dark"),
            "focusMinutes": int(settings.get("focusMinutes", 25)),
            "shortBreakMinutes": int(settings.get("shortBreakMinutes", 5)),
            "longBreakMinutes": int(settings.get("longBreakMinutes", 15)),
            "sessionsBeforeLongBreak": int(settings.get("sessionsBeforeLongBreak", 4)),
            "autoTransition": settings.get("autoTransition") != "false",
            "notificationsEnabled": settings.get("notificationsEnabled") != "false",
            "breakReminders": settings.get("breakReminders") != "false",
            "deadlineReminders": settings.get("deadlineReminders") != "false",
            "autoPauseMusic": settings.get("autoPauseMusic") != "false",
            "defaultVolume": int(settings.get("defaultVolume", 65)),
            "activeBlockerProfile": settings.get("activeBlockerProfile", "Study Mode"),
            "blockerActive": settings.get("blockerActive") == "true",
            "language": settings.get("language", "en")
        },
        "tasks": [{
            "id": t["id"],
            "title": t["title"],
            "description": t.get("description", ""),
            "priority": t["priority"],
            "category": t["category"],
            "deadline": t["deadline"],
            "completed": bool(t["completed"]),
            "completedAt": t.get("completed_at"),
            "linkedSessions": t.get("linked_sessions", 0),
            "createdAt": t.get("created_at")
        } for t in tasks],
        "sessions": [{
            "id": s["id"],
            "taskId": s.get("task_id"),
            "sessionType": s["session_type"],
            "plannedMinutes": s["planned_minutes"],
            "actualMinutes": s["actual_minutes"],
            "status": s["status"],
            "startedAt": s["started_at"],
            "endedAt": s["ended_at"],
            "notes": s.get("notes", "")
        } for s in sessions],
        "habits": habits,
        "goals": [{
            "id": g["id"],
            "title": g["title"],
            "period": g["period"],
            "targetHours": g["target_hours"],
            "loggedHours": g["logged_hours"],
            "deadline": g["deadline"],
            "completed": bool(g["completed"]),
            "createdAt": g["created_at"]
        } for g in goals],
        "notes": [{
            "id": n["id"],
            "title": n["title"],
            "content": n["content"],
            "entryType": n["entry_type"],
            "mood": n.get("mood", "Focused"),
            "tags": n.get("tags", ""),
            "updatedAt": n["updated_at"],
            "createdAt": n["created_at"]
        } for n in notes],
        "achievements": [{
            "id": a["id"],
            "code": a["code"],
            "title": a["title"],
            "description": a["description"],
            "thresholdType": a["threshold_type"],
            "thresholdValue": a["threshold_value"],
            "unlocked": bool(a["unlocked"]),
            "unlockedAt": a.get("unlocked_at")
        } for a in achievements],
        "blockedWebsites": blocked,
        "dailyStatistics": stats
    }

@api_bp.route('/bootstrap', methods=['GET'])
def bootstrap():
    return jsonify(get_snapshot())

@api_bp.route('/tasks', methods=['POST'])
def create_task():
    data = request.json or {}
    title = data.get('title', '').strip()
    if not title:
        return jsonify({"error": "Task title is required"}), 400

    conn = get_db_connection()
    c = conn.cursor()
    now_iso = datetime.utcnow().isoformat() + "Z"
    c.execute("""
        INSERT INTO Tasks (user_id, title, description, priority, category, deadline, completed, completed_at, linked_sessions, created_at)
        VALUES (1, ?, ?, ?, ?, ?, 0, NULL, 0, ?)
    """, (
        title,
        data.get('description', ''),
        data.get('priority', 'Medium'),
        data.get('category', 'General'),
        data.get('deadline', datetime.utcnow().date().isoformat()),
        now_iso
    ))
    conn.commit()
    conn.close()
    return jsonify(get_snapshot())

@api_bp.route('/tasks/<int:task_id>', methods=['PUT'])
def update_task(task_id):
    data = request.json or {}
    conn = get_db_connection()
    c = conn.cursor()
    c.execute("SELECT * FROM Tasks WHERE id = ?", (task_id,))
    t = c.fetchone()
    if not t:
        conn.close()
        return jsonify({"error": "Task not found"}), 404

    completed = data.get('completed', bool(t['completed']))
    completed_at = datetime.utcnow().isoformat() + "Z" if completed and not t['completed'] else (t['completed_at'] if completed else None)

    c.execute("""
        UPDATE Tasks
        SET title = ?, description = ?, priority = ?, category = ?, deadline = ?, completed = ?, completed_at = ?
        WHERE id = ?
    """, (
        data.get('title', t['title']),
        data.get('description', t['description']),
        data.get('priority', t['priority']),
        data.get('category', t['category']),
        data.get('deadline', t['deadline']),
        1 if completed else 0,
        completed_at,
        task_id
    ))
    conn.commit()
    conn.close()
    return jsonify(get_snapshot())

@api_bp.route('/tasks/<int:task_id>', methods=['DELETE'])
def delete_task(task_id):
    conn = get_db_connection()
    c = conn.cursor()
    c.execute("DELETE FROM Tasks WHERE id = ?", (task_id,))
    conn.commit()
    conn.close()
    return jsonify(get_snapshot())

@api_bp.route('/sessions', methods=['POST'])
def log_session():
    data = request.json or {}
    conn = get_db_connection()
    c = conn.cursor()
    now_iso = datetime.utcnow().isoformat() + "Z"
    planned = data.get('plannedMinutes', 25)
    actual = data.get('actualMinutes', planned)

    c.execute("""
        INSERT INTO Sessions (user_id, task_id, session_type, planned_minutes, actual_minutes, status, started_at, ended_at, notes)
        VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        data.get('taskId'),
        data.get('sessionType', 'focus'),
        planned,
        actual,
        data.get('status', 'completed'),
        data.get('startedAt', now_iso),
        data.get('endedAt', now_iso),
        data.get('notes', '')
    ))

    task_id = data.get('taskId')
    if task_id and data.get('status') == 'completed':
        c.execute("UPDATE Tasks SET linked_sessions = linked_sessions + 1 WHERE id = ?", (task_id,))

    conn.commit()
    conn.close()
    return jsonify(get_snapshot())

@api_bp.route('/assistant/ask', methods=['POST'])
def assistant_ask():
    data = request.json or {}
    prompt = data.get('prompt', '').strip()
    mode = data.get('mode', 'explain')
    language = data.get('language', 'en')
    if not prompt:
        return jsonify({"error": "Prompt cannot be empty"}), 400

    res = ask_study_assistant(prompt, mode, language)
    return jsonify(res)

@api_bp.route('/settings', methods=['PUT'])
def update_settings():
    data = request.json or {}
    conn = get_db_connection()
    c = conn.cursor()
    now_iso = datetime.utcnow().isoformat() + "Z"
    for k, v in data.items():
        c.execute("INSERT OR REPLACE INTO Settings (key, value, updated_at) VALUES (?, ?, ?)", (str(k), str(v), now_iso))
    conn.commit()
    conn.close()
    return jsonify(get_snapshot())
