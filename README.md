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
8. Select **Register**, create an account with your name, email, and a password of at least 8 characters, then log in. Each account has its own local SQLite workspace; passwords are stored as salted hashes and login sessions use an HTTP-only cookie.

The Node app stores authentication data in `focusflow-auth.db` and creates a separate `focusflow-user-<id>.db` workspace for each registered account. These local data files are excluded from Git.

---

## 🌐 Deploy the Website with Working Registration

GitHub Pages hosts the frontend only. To use registration and save account data, deploy the API separately and connect it to a persistent PostgreSQL database:

1. Create a free PostgreSQL project at [Neon](https://neon.tech/) and copy its connection string. Keep it private.
2. In [Render](https://render.com/), create a **Blueprint** from this GitHub repository. The included `render.yaml` configures a free API service. Set its `DATABASE_URL` environment variable to the Neon connection string, then deploy.
3. Wait for the Render service to become live and confirm its `/health` endpoint returns `{"ok":true}`.
4. In GitHub, open **Settings → Secrets and variables → Actions → Variables** and add `VITE_API_BASE_URL` with the Render service URL (for example, `https://focus-flow-api.onrender.com`, without a trailing slash).
5. In **Actions → Deploy website to GitHub Pages**, run the workflow on `main`. Registration and login will use the hosted API; account/workspace database snapshots are stored in PostgreSQL.

The free Render service may sleep when idle; its first request can take longer while it wakes. PostgreSQL data stays in Neon. Never commit or share the database connection string.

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
- **Focus sessions**: Deep Focus offers 25, 45, 60, and 90-minute sessions and suppresses Focus Flow in-app alerts while a focus timer is running.
- **Full Focus Mode**: Open the distraction-free timer from the dashboard or Pomodoro page. It uses the same timestamp-based Pomodoro state and recorded session history as the regular timer.
- **Local focus audio**: Import MP3, WAV, M4A, OGG, AAC, or FLAC audio files in Music Studio. Audio and playlists are saved in this browser's IndexedDB and are never uploaded; browser storage can be cleared by the user or browser. Repeat and shuffle are available, and the selected local song can optionally start with a focus session.
- **Productivity analytics**: Dashboard weekly and current-month totals use recorded SQLite DailyStatistics, with up to 90 days loaded for summaries.
- **Optional Windows app restrictions**: On Windows, open **App Restrictions** and explicitly connect the included `windows-companion/FocusFlowFirewall.ps1` helper. Windows will request Administrator permission. The helper lists Start Menu shortcuts to executable files; selected executables receive temporary inbound and outbound Windows Firewall rules only after the user confirms a focus session. FocusX verifies the rules before starting the timer and restores them on pause, reset, completion, or logout. A scheduled restore is also registered as a recovery safeguard. If PowerShell policy or UAC prevents the companion from starting, the restriction is not reported as active and a selected-app focus start is blocked. The helper does not bypass execution policy.
- **Windows restriction limitations**: Firewall rules restrict network traffic for selected executable paths; they do not prevent those apps from opening. Store-packaged apps may not be listed. Selecting a browser executable affects that browser's entire network access, not an individual website. Keep the optional helper running only while needed. Individual app notifications cannot be silenced by this feature; use Windows Do Not Disturb for the closest system-wide option.
- **Website block plan**: Add YouTube, Facebook, WhatsApp Web, Instagram, TikTok, or a custom domain to a profile. The optional Windows hosts-file script requires you to run it manually as Administrator and type APPLY or REMOVE. It affects only listed hostnames and their `www` names, may be bypassed by VPN/encrypted DNS/cache/direct-IP use, and never starts or restores automatically with a focus session. It does not block app processes or silence Windows/app notifications.
- **Notifications**: FocusX settings control FocusX-generated alerts only. Configure Windows Settings > System > Notifications > Do not disturb to manage notifications from other applications.
