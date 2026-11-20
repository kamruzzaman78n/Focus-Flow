import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Download,
  Flame,
  Maximize2,
  Music,
  Play,
  Target,
  AlertTriangle,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type {
  DailyStat,
  FocusSessionRecord,
  HabitItem,
  ModuleId,
  TaskItem,
  UserProfile,
  WindowsApplicationTarget,
  WindowsCompanionStatus,
} from '../types/models';

interface DashboardViewProps {
  user: UserProfile;
  tasks: TaskItem[];
  sessions: FocusSessionRecord[];
  habits: HabitItem[];
  dailyStatistics: DailyStat[];
  windowsStatus: WindowsCompanionStatus;
  selectedApplications: WindowsApplicationTarget[];
  onNavigate: (module: ModuleId) => void;
  onQuickStartFocus: (taskId?: number | null) => void;
  onStartFullFocus: () => void;
  onOpenMusic: () => void;
  onToggleTaskComplete: (task: TaskItem) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  user,
  tasks,
  sessions,
  habits,
  dailyStatistics,
  windowsStatus,
  selectedApplications,
  onNavigate,
  onQuickStartFocus,
  onStartFullFocus,
  onOpenMusic,
  onToggleTaskComplete,
}) => {
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayStat = dailyStatistics.find((d) => d.date === todayStr);
  const todayFocusMinutes = todayStat?.focusMinutes ?? 0;
  const completedTasksCount = tasks.filter((t) => t.completed).length;
  const pendingTasks = tasks.filter((t) => !t.completed);

  // Calculate active consecutive study streak from dailyStatistics
  const activeDates = new Set(
    dailyStatistics.filter((d) => d.focusMinutes > 0).map((d) => d.date)
  );
  let streakDays = 0;
  const checkDate = new Date();
  if (!activeDates.has(todayStr)) {
    checkDate.setDate(checkDate.getDate() - 1);
  }
  while (activeDates.has(checkDate.toISOString().slice(0, 10))) {
    streakDays += 1;
    checkDate.setDate(checkDate.getDate() - 1);
  }

  const habitsDoneToday = habits.filter((h) => h.completedDates.includes(todayStr)).length;

  const last7Days: DailyStat[] = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const iso = d.toISOString().slice(0, 10);
    return (
      dailyStatistics.find((s) => s.date === iso) || {
        date: iso,
        focusMinutes: 0,
        completedTasks: 0,
        pomodoroCount: 0,
        interruptedSessions: 0,
        productivityScore: 0,
      }
    );
  });

  const maxWeeklyMinutes = Math.max(1, ...last7Days.map((d) => d.focusMinutes));
  const weeklyFocusMinutes = last7Days.reduce((sum, day) => sum + day.focusMinutes, 0);
  const weeklyPomodoros = last7Days.reduce((sum, day) => sum + day.pomodoroCount, 0);
  const monthPrefix = todayStr.slice(0, 7);
  const monthlyStats = dailyStatistics.filter((stat) => stat.date.startsWith(monthPrefix));
  const monthlyFocusMinutes = monthlyStats.reduce((sum, day) => sum + day.focusMinutes, 0);
  const monthlyPomodoros = monthlyStats.reduce((sum, day) => sum + day.pomodoroCount, 0);

  const formatDuration = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  };

  return (
    <div className="space-y-8">
      {/* Welcome & Quick Focus Banner */}
      <section className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {[user.program, user.university].filter(Boolean).join(' · ') || 'Personal workspace'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Welcome back, {user.name}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            You have {pendingTasks.length} active tasks queued and {habitsDoneToday} of{' '}
            {habits.length} daily wellness habits logged today. Start a distraction-free Pomodoro
            block to build momentum.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onStartFullFocus}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold shadow-lg shadow-indigo-950/20 transition hover:-translate-y-0.5 hover:from-indigo-500 hover:to-violet-500"
          >
            <Maximize2 className="w-4 h-4" />
            <span>Full Focus</span>
          </button>
          <button
            type="button"
            onClick={onOpenMusic}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm font-semibold transition hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Music className="w-4 h-4" />
            <span>Music Studio</span>
          </button>
          <a
            href="/FOCUS-FLOW-Complete-Project.zip"
            download="FOCUS-FLOW-Complete-Project.zip"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
            title="Download full project ZIP for Visual Studio Code"
          >
            <Download className="w-4 h-4" />
            <span>Download Project ZIP</span>
          </a>
          <button
            type="button"
            onClick={() => onQuickStartFocus(pendingTasks[0]?.id ?? null)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Quick-Start 25m Focus</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('javafx-guide')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>JavaFX Phase 1 Guide</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* Metrics are based on recorded workspace statistics */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Today&apos;s Focus Time</span>
            <Clock className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            {formatDuration(todayFocusMinutes)}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {todayStat?.pomodoroCount ?? 0} completed focus blocks
          </p>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Completed Tasks</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            {completedTasksCount} / {tasks.length}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {pendingTasks.filter((t) => t.priority === 'High').length} high-priority remaining
          </p>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Current Study Streak</span>
            <Flame className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            {streakDays} {streakDays === 1 ? 'Day' : 'Days'}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Verified via SQLite DailyStatistics
          </p>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Daily Focus Index</span>
            <Target className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            {todayStat?.productivityScore ?? 0}%
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Recorded from today&apos;s focus activity
          </p>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>This Week</span>
            <Clock className="w-4 h-4 text-sky-500" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            {formatDuration(weeklyFocusMinutes)}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {weeklyPomodoros} recorded focus sessions
          </p>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>This Month</span>
            <Target className="w-4 h-4 text-violet-500" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            {formatDuration(monthlyFocusMinutes)}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {monthlyPomodoros} recorded focus sessions
          </p>
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          {windowsStatus.activeSessions.length > 0 ? (
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />
          ) : (
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
          )}
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {windowsStatus.activeSessions.length > 0
                ? 'Temporary app restrictions active'
                : 'App restriction status'}
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {windowsStatus.activeSessions.length > 0
                ? `${windowsStatus.activeSessions.reduce((total, session) => total + session.activeRuleCount, 0)} Windows Firewall rules active. Apps may still open; their network traffic is restricted.`
                : selectedApplications.length > 0
                  ? `Selected: ${selectedApplications.map((application) => application.name).join(', ')}. Restrictions activate only after confirmation at focus start.`
                  : 'No desktop apps selected. Choose supported executables to use temporary network restrictions.'}
            </p>
            <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
              Individual third-party app notifications are not silenced.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('app-control')}
          className="shrink-0 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 transition hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:text-slate-200 dark:hover:text-indigo-300"
        >
          Manage restrictions
        </button>
      </section>

      {/* Main Two-Column Split: Weekly Productivity Chart + Upcoming Tasks */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Weekly Focus Bar Chart */}
        <div className="lg:col-span-7 p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Weekly Focus Output
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Recorded focus time across the past 7 days
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              Full Analytics &amp; PDF
            </button>
          </div>

          <div className="grid grid-cols-7 gap-3 items-end h-52 pt-4 pb-2 border-b border-slate-200 dark:border-slate-800">
            {last7Days.map((day) => {
              const heightPct = Math.round((day.focusMinutes / maxWeeklyMinutes) * 100);
              const isToday = day.date === todayStr;
              const weekday = new Date(`${day.date}T12:00:00`).toLocaleDateString('en-US', {
                weekday: 'short',
              });
              return (
                <div key={day.date} className="flex flex-col items-center h-full justify-end gap-2">
                  <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {day.focusMinutes}m
                  </span>
                  <div className="w-full max-w-[38px] bg-slate-100 dark:bg-slate-800/70 rounded-t-md h-36 flex items-end overflow-hidden">
                    <div
                      style={{ height: `${heightPct}%` }}
                      className={`w-full rounded-t-md transition-opacity duration-150 ${
                        isToday
                          ? 'bg-indigo-600 dark:bg-indigo-500'
                          : 'bg-slate-400/70 dark:bg-slate-600 hover:opacity-90'
                      }`}
                      title={`${day.date}: ${day.focusMinutes} focus mins, ${day.completedTasks} tasks`}
                    />
                  </div>
                  <span
                    className={`text-xs ${
                      isToday
                        ? 'font-semibold text-indigo-600 dark:text-indigo-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {weekday}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-4 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span>
              7-Day Total:{' '}
              <strong className="font-mono text-slate-800 dark:text-slate-200">
                {formatDuration(weeklyFocusMinutes)}
              </strong>
            </span>
            <span>
              Completed Pomodoros:{' '}
              <strong className="font-mono text-slate-800 dark:text-slate-200">
                {weeklyPomodoros}
              </strong>
            </span>
          </div>
        </div>

        {/* Upcoming Priority Tasks */}
        <div className="lg:col-span-5 p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Upcoming Deadlines
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Check off completed items or launch a linked Pomodoro
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('tasks')}
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                Manage All
              </button>
            </div>

            {pendingTasks.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Every scheduled task is complete.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('tasks')}
                  className="px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold cursor-pointer"
                >
                  Create New Task
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {pendingTasks.slice(0, 4).map((task) => (
                  <div
                    key={task.id}
                    className="py-3 flex items-start justify-between gap-3 group"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => onToggleTaskComplete(task)}
                        aria-label={`Mark ${task.title} complete`}
                        className="mt-0.5 w-4 h-4 rounded border border-slate-300 dark:border-slate-600 hover:border-indigo-500 flex items-center justify-center shrink-0 cursor-pointer"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {task.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                          {task.priority === 'High' && (
                            <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
                              <AlertTriangle className="w-3 h-3" />
                              High Priority
                            </span>
                          )}
                          {task.priority !== 'High' && <span>{task.priority} Priority</span>}
                          <span aria-hidden="true">·</span>
                          <span>{task.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>Due {task.deadline}</span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onQuickStartFocus(task.id)}
                      title="Start Pomodoro linked to this task"
                      className="px-2.5 py-1.5 rounded-md text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Focus
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-4 mt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Recent Activity</span>
            <span className="font-mono tabular-nums">
              {sessions.length} total sessions stored in focusflow.db
            </span>
          </div>
        </div>
      </section>

      {/* Recent Focus Activity Table */}
      <section className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Recent Focus &amp; Wellness Activity
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Verified Pomodoro and Deep Focus blocks persisted in SQLite
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('pomodoro')}
            className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer whitespace-nowrap shrink-0"
          >
            Open Timer History
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pr-4 font-medium">Session Type</th>
                <th className="py-2.5 px-4 font-medium">Linked Task</th>
                <th className="py-2.5 px-4 font-medium">Status</th>
                <th className="py-2.5 px-4 font-medium text-right">Duration</th>
                <th className="py-2.5 pl-4 font-medium text-right">Completed At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {sessions.slice(0, 5).map((s) => {
                const linkedTask = tasks.find((t) => t.id === s.taskId);
                return (
                  <tr
                    key={s.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-2.5 pr-4 font-medium text-slate-900 dark:text-slate-100 capitalize">
                      {s.sessionType.replace('_', ' ')}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 dark:text-slate-400 truncate max-w-xs">
                      {linkedTask ? linkedTask.title : 'General Study Session'}
                    </td>
                    <td className="py-2.5 px-4 text-xs">
                      {s.status === 'completed' ? (
                        <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Completed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-medium">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Interrupted
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                      {s.actualMinutes}m
                    </td>
                    <td className="py-2.5 pl-4 text-right font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
                      {new Date(s.endedAt).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
