# FOCUS FLOW — Complete Project Installation & Execution Guide

Welcome to **FOCUS FLOW — AI-Powered Smart Productivity & Digital Wellness Desktop Application**.
This package contains the complete production-grade source code for both the **Full-Stack Web/Desktop application (Node.js/Express + React 19 + TypeScript)**, the alternative **Python Flask REST API backend**, and the **Java 21 + JavaFX 21 Desktop application** for academic BSc evaluation.

---

## 📁 Project Architecture & Folder Structure

```text
FOCUS-FLOW-Complete-Project/
├── src/                          # Frontend Application (React 19 + Tailwind v4 + Lucide)
│   ├── assets/images/            # High-fidelity photography & profile avatars
│   ├── components/               # Modular functional UI modules:
│   │   ├── DashboardView.tsx     # Module 1: Dashboard & metrics
│   │   ├── PomodoroView.tsx      # Module 2: Timestamp-accurate Pomodoro
│   │   ├── DeepFocusBlockerView.tsx # Module 3 & 5: Deep Focus & Website Blocker
│   │   ├── TasksCalendarView.tsx # Module 6 & 7: Task Manager & Study Calendar
│   │   ├── HabitsGoalsView.tsx   # Module 9 & 10: Habit Tracker & Study Goals
│   │   ├── StudyAssistantView.tsx# Module 4: Bilingual AI Study Coach (EN & BN)
│   │   ├── MusicNotesView.tsx    # Module 8 & 13: Procedural Soundscape & Notes
│   │   ├── AnalyticsAchievementsView.tsx # Module 11 & 12: PDF & Milestones
│   │   ├── FloatingMiniTimer.tsx # Module 15: Always-on-top mini window
│   │   ├── JavaFxGuideView.tsx   # Academic JavaFX 21 & BSc Thesis Guide
│   │   └── SettingsView.tsx      # Module 16: Settings & JSON backup
│   ├── services/
│   │   ├── api.ts                # Typed REST client with error recovery
│   │   └── audioEngine.ts        # Procedural Web Audio synthesizer (Rain, Lo-Fi, Ocean, Forest, Hearth)
│   ├── types/                    # Domain models & SQLite typing
│   ├── App.tsx                   # Main layout, router & timer state engine
│   ├── index.css                 # Tailwind CSS v4 styling & dark theme
│   └── main.tsx                  # React DOM mount point
│
├── server.ts                     # Full-Stack Node.js/Express + SQLite engine + Gemini AI
├── focusflow.db                  # Local SQLite 10-table database
├── package.json                  # NPM scripts & dependencies
├── tsconfig.json                 # TypeScript 2022 configuration
├── vite.config.ts                # Vite 6 bundler config
│
├── python-backend/               # Python 3 + Flask REST API
│   ├── app.py                    # Flask server entrypoint
│   ├── requirements.txt          # Python dependencies
│   ├── .env.example              # Environment variables template
│   └── app/
│       ├── models/database.py    # SQLite 10-table schema & seed data
│       ├── routes/api_routes.py  # REST endpoints (/api/bootstrap, /tasks, /sessions)
│       └── services/             # Gemini API study assistant & offline fallback
│
├── java-desktop/                 # Java 21 + JavaFX 21 Desktop Project
│   ├── pom.xml                   # Maven project with SQLite JDBC, Gson, OpenPDF
│   ├── README.md                 # Windows 10/11 PowerShell run commands
│   └── src/main/                 # Main.java, PomodoroService, DatabaseManager
│
├── .env.example                  # Safe environment template (no real secrets)
├── index.html                    # Single Page App HTML template
└── README.md                     # This installation manual
```

---

## 🚀 Quick Start in Visual Studio Code (Option 1: Recommended Full-Stack)

### Prerequisites:
- **Node.js**: v18.0.0 or newer (v20+ recommended)
- **VS Code**: Visual Studio Code on Windows 10/11, macOS, or Linux

### Steps:
1. Extract `FOCUS-FLOW-Complete-Project.zip` to your computer.
2. Open the extracted folder in **Visual Studio Code**:
   - `File -> Open Folder... -> Select FOCUS-FLOW-Complete-Project`
3. Open the integrated terminal (`Ctrl + ~` or ``Ctrl + ` ``).
4. Install dependencies:
   ```bash
   npm install
   ```
5. *(Optional)* Add your Google Gemini API key to `.env` (create a `.env` file by copying `.env.example`):
   ```bash
   cp .env.example .env
   # Open .env and set GEMINI_API_KEY="your_actual_key"
   ```
   *Note: Focus Flow includes built-in offline study coach guidance if no key is provided!*
6. Start the development server:
   ```bash
   npm run dev
   ```
7. Open your browser and navigate to:
   ```text
   http://localhost:3000
   ```

---

## 🐍 Alternative: Python Flask Backend (Option 2)

If you prefer running the Python backend:

1. Open terminal inside `python-backend/`:
   ```bash
   cd python-backend
   ```
2. Create and activate a virtual environment:
   ```bash
   # Windows:
   python -m venv venv
   .\venv\Scripts\activate

   # Linux/macOS:
   python3 -m venv venv
   source venv/bin/activate
   ```
3. Install required packages:
   ```bash
   pip install -r requirements.txt
   ```
4. Initialize the SQLite database and start the server:
   ```bash
   python app.py
   ```
5. The Flask API runs on `http://127.0.0.1:5000`.

---

## ☕ Java 21 + JavaFX 21 Academic Desktop Project (Option 3)

For academic grading or BSc presentations:

1. Navigate to the `java-desktop/` folder:
   ```bash
   cd java-desktop
   ```
2. Verify Java 21 and Maven:
   ```bash
   java -version
   mvn -version
   ```
3. Run the desktop application:
   ```bash
   mvn clean compile
   mvn javafx:run
   ```

---

## 🔒 Security & Data Privacy
- **Zero Hardcoded Secrets**: This project contains no plain-text API keys, passwords, or personal credentials.
- **Local Persistence**: All tasks, sessions, habits, notes, and goals are stored in your local `focusflow.db` SQLite database.
- **Safe Website Blocker**: The website blocker uses non-destructive hosts-file manipulation with `.bak` backups and emergency recovery.
