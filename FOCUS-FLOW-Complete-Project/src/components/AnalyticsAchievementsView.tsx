import React, { useState } from 'react';
import { Award, CheckCircle2, Download, Lock } from 'lucide-react';
import { jsPDF } from 'jspdf';
import type {
  AchievementItem,
  DailyStat,
  FocusSessionRecord,
  TaskItem,
  UserProfile,
} from '../types/models';

interface AnalyticsAchievementsViewProps {
  user: UserProfile;
  dailyStatistics: DailyStat[];
  sessions: FocusSessionRecord[];
  tasks: TaskItem[];
  achievements: AchievementItem[];
}

export const AnalyticsAchievementsView: React.FC<AnalyticsAchievementsViewProps> = ({
  user,
  dailyStatistics,
  sessions,
  tasks,
  achievements,
}) => {
  const [range, setRange] = useState<'daily' | 'weekly' | 'monthly'>('weekly');

  const completedFocusSessions = sessions.filter(
    (s) => s.status === 'completed' && (s.sessionType === 'focus' || s.sessionType === 'deep_focus')
  );
  const totalFocusMinutes = completedFocusSessions.reduce((acc, s) => acc + s.actualMinutes, 0);
  const totalFocusHours = (totalFocusMinutes / 60).toFixed(1);
  const completedTasksCount = tasks.filter((t) => t.completed).length;

  // Determine most productive time-of-day window from actual session timestamps
  const bucketCounts = { Morning: 0, Afternoon: 0, Evening: 0 };
  for (const s of completedFocusSessions) {
    const hr = new Date(s.startedAt).getHours();
    if (hr < 12) bucketCounts.Morning += s.actualMinutes;
    else if (hr < 17) bucketCounts.Afternoon += s.actualMinutes;
    else bucketCounts.Evening += s.actualMinutes;
  }
  const peakPeriod = (Object.entries(bucketCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ??
    'Morning') as string;

  const sliceCount = range === 'daily' ? 1 : range === 'weekly' ? 7 : 30;
  const visibleStats = dailyStatistics.slice(-sliceCount);
  const maxMins = Math.max(60, ...visibleStats.map((s) => s.focusMinutes));

  const generatePdfReport = () => {
    const doc = new jsPDF();
    const generatedDate = new Date().toLocaleString();

    doc.setFontSize(18);
    doc.text('FOCUS FLOW — Productivity & Digital Wellness Report', 14, 20);

    doc.setFontSize(10);
    doc.text(`Student: ${user.name} (${user.program})`, 14, 29);
    doc.text(`Institution: ${user.university}`, 14, 35);
    doc.text(`Generated: ${generatedDate}`, 14, 41);

    doc.line(14, 45, 196, 45);

    doc.setFontSize(13);
    doc.text('1. Executive Summary (Verified SQLite Activity)', 14, 55);

    doc.setFontSize(10);
    doc.text(`Total Completed Focus Hours: ${totalFocusHours} hrs (${totalFocusMinutes} mins)`, 18, 64);
    doc.text(`Completed Pomodoro / Deep Focus Blocks: ${completedFocusSessions.length}`, 18, 71);
    doc.text(`Completed Academic & Project Tasks: ${completedTasksCount} / ${tasks.length}`, 18, 78);
    doc.text(`Most Productive Study Window: ${peakPeriod}`, 18, 85);
    doc.text(
      `Unlocked Achievements: ${achievements.filter((a) => a.unlocked).length} / ${achievements.length}`,
      18,
      92
    );

    doc.setFontSize(13);
    doc.text('2. Recent Daily Focus Breakdown', 14, 106);

    let y = 115;
    doc.setFontSize(9);
    doc.text('Date', 18, y);
    doc.text('Focus Mins', 65, y);
    doc.text('Pomodoros', 105, y);
    doc.text('Tasks Completed', 145, y);
    y += 6;

    for (const row of dailyStatistics.slice(-10)) {
      doc.text(row.date, 18, y);
      doc.text(`${row.focusMinutes}m`, 65, y);
      doc.text(String(row.pomodoroCount), 105, y);
      doc.text(String(row.completedTasks), 145, y);
      y += 6;
    }

    y += 8;
    doc.setFontSize(13);
    doc.text('3. Unlocked Milestones', 14, y);
    y += 8;
    doc.setFontSize(9);
    const unlockedList = achievements.filter((a) => a.unlocked);
    if (unlockedList.length === 0) {
      doc.text('No achievements unlocked yet.', 18, y);
    } else {
      for (const ach of unlockedList) {
        doc.text(`- ${ach.title}: ${ach.description}`, 18, y);
        y += 6;
      }
    }

    doc.save(`FocusFlow-Productivity-Report-${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Productivity Analytics &amp; Achievements
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Quantitative focus trends, peak study hours, downloadable PDF reports, and SQLite
            milestones
          </p>
        </div>

        <button
          type="button"
          onClick={generatePdfReport}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          <span>Export PDF Report</span>
        </button>
      </div>

      {/* Summary KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <span className="text-xs text-slate-500 dark:text-slate-400">Total Focus Hours</span>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            {totalFocusHours}h
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {totalFocusMinutes} verified minutes
          </p>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <span className="text-xs text-slate-500 dark:text-slate-400">Pomodoro Sessions</span>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            {completedFocusSessions.length}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {sessions.filter((s) => s.status === 'interrupted').length} interrupted sessions
          </p>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <span className="text-xs text-slate-500 dark:text-slate-400">Completed Tasks</span>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            {completedTasksCount}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Out of {tasks.length} total tasks
          </p>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <span className="text-xs text-slate-500 dark:text-slate-400">Peak Productive Window</span>
          <div className="text-2xl font-bold text-slate-900 dark:text-slate-50">{peakPeriod}</div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Highest uninterrupted focus density
          </p>
        </div>
      </section>

      {/* Productivity Trend Chart */}
      <section className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Productivity Trend ({range})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Daily focus minutes and completed task velocity
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 w-fit">
            {(['daily', 'weekly', 'monthly'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize cursor-pointer whitespace-nowrap shrink-0 ${
                  range === r
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-end gap-3 h-52 pt-4 pb-2 border-b border-slate-200 dark:border-slate-800 overflow-x-auto">
          {visibleStats.map((stat) => {
            const pct = Math.max(6, Math.round((stat.focusMinutes / maxMins) * 100));
            return (
              <div
                key={stat.date}
                className="flex-1 min-w-[44px] flex flex-col items-center justify-end h-full gap-2"
              >
                <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {stat.focusMinutes}m
                </span>
                <div className="w-full max-w-[40px] h-36 bg-slate-100 dark:bg-slate-800/70 rounded-t-md flex items-end overflow-hidden">
                  <div
                    style={{ height: `${pct}%` }}
                    className="w-full bg-indigo-600 dark:bg-indigo-500 rounded-t-md"
                  />
                </div>
                <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {stat.date.slice(5)}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Achievements Section */}
      <section className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Verified Activity Achievements
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Milestones unlock automatically from stored sessions, streaks, and completed tasks in
              SQLite
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
            {achievements.filter((a) => a.unlocked).length} / {achievements.length} Unlocked
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {achievements.map((ach) => (
            <div
              key={ach.id}
              className={`p-4 rounded-xl border space-y-2 transition-opacity ${
                ach.unlocked
                  ? 'border-indigo-200 dark:border-indigo-900/70 bg-indigo-50/30 dark:bg-indigo-950/20'
                  : 'border-slate-200 dark:border-slate-800 opacity-75'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {ach.unlocked ? (
                    <Award className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  ) : (
                    <Lock className="w-4 h-4 text-slate-400" />
                  )}
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {ach.title}
                  </h3>
                </div>
                {ach.unlocked && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                )}
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {ach.description}
              </p>

              <p className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-500">
                {ach.unlocked && ach.unlockedAt
                  ? `Unlocked ${new Date(ach.unlockedAt).toLocaleDateString()}`
                  : `Requirement: ${ach.thresholdValue} ${ach.thresholdType.replace('_', ' ')}`}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
