import React, { useState } from 'react';
import { Check, Edit3, Flame, Plus, Target, Trash2, X } from 'lucide-react';
import type { HabitItem, StudyGoal } from '../types/models';

interface HabitsGoalsViewProps {
  habits: HabitItem[];
  goals: StudyGoal[];
  onCreateHabit: (data: { title: string; category: string; targetDaysPerWeek: number }) => void;
  onUpdateHabit: (
    id: number,
    data: Partial<{ title: string; category: string; targetDaysPerWeek: number }>
  ) => void;
  onToggleHabitDate: (id: number, date: string) => void;
  onDeleteHabit: (id: number) => void;
  onCreateGoal: (data: {
    title: string;
    period: 'Daily' | 'Weekly' | 'Monthly';
    targetHours: number;
    deadline: string;
  }) => void;
  onUpdateGoalHours: (id: number, nextLoggedHours: number) => void;
  onDeleteGoal: (id: number) => void;
}

export const HabitsGoalsView: React.FC<HabitsGoalsViewProps> = ({
  habits,
  goals,
  onCreateHabit,
  onUpdateHabit,
  onToggleHabitDate,
  onDeleteHabit,
  onCreateGoal,
  onUpdateGoalHours,
  onDeleteGoal,
}) => {
  const [habitTitle, setHabitTitle] = useState('');
  const [habitCategory, setHabitCategory] = useState('Academic');
  const [habitTargetDays, setHabitTargetDays] = useState(5);

  const [editingHabitId, setEditingHabitId] = useState<number | null>(null);
  const [editHabitTitle, setEditHabitTitle] = useState('');

  const [goalTitle, setGoalTitle] = useState('');
  const [goalPeriod, setGoalPeriod] = useState<'Daily' | 'Weekly' | 'Monthly'>('Weekly');
  const [goalTargetHours, setGoalTargetHours] = useState(12);
  const [goalDeadline, setGoalDeadline] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().slice(0, 10);
  });

  const last7Dates = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return d.toISOString().slice(0, 10);
  });

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          Habit Tracker &amp; Study Goals
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
          Build sustainable daily study rituals and track daily, weekly, and monthly focus-hour
          targets
        </p>
      </div>

      {/* Habit Tracker Section */}
      <section className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Daily Habit Matrix (Last 7 Days)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Click any day cell to log or undo completion; streaks recalculate automatically
            </p>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!habitTitle.trim()) return;
            onCreateHabit({
              title: habitTitle.trim(),
              category: habitCategory,
              targetDaysPerWeek: habitTargetDays,
            });
            setHabitTitle('');
          }}
          className="grid grid-cols-1 sm:grid-cols-12 gap-3"
        >
          <input
            type="text"
            value={habitTitle}
            onChange={(e) => setHabitTitle(e.target.value)}
            placeholder="New study or digital wellness habit..."
            className="sm:col-span-6 px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100"
          />
          <select
            value={habitCategory}
            onChange={(e) => setHabitCategory(e.target.value)}
            className="sm:col-span-3 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100"
          >
            <option value="Academic">Academic</option>
            <option value="Digital Wellness">Digital Wellness</option>
            <option value="Health">Health</option>
            <option value="Reflection">Reflection</option>
          </select>
          <select
            value={habitTargetDays}
            onChange={(e) => setHabitTargetDays(Number(e.target.value))}
            className="sm:col-span-1 px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
          >
            {[3, 4, 5, 6, 7].map((n) => (
              <option key={n} value={n}>
                {n}d
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add Habit</span>
          </button>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pr-4 font-medium">Habit</th>
                {last7Dates.map((iso) => (
                  <th key={iso} className="py-2.5 px-2 text-center font-mono tabular-nums">
                    {new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', {
                      weekday: 'short',
                    })}
                    <div className="text-[10px] opacity-75">{iso.slice(8, 10)}</div>
                  </th>
                ))}
                <th className="py-2.5 px-3 text-right font-medium">Weekly %</th>
                <th className="py-2.5 px-3 text-right font-medium">Streak</th>
                <th className="py-2.5 pl-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {habits.map((habit) => {
                const weekDone = last7Dates.filter((d) => habit.completedDates.includes(d)).length;
                const pct = Math.min(
                  100,
                  Math.round((weekDone / Math.max(1, habit.targetDaysPerWeek)) * 100)
                );

                return (
                  <tr key={habit.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="py-3 pr-4">
                      {editingHabitId === habit.id ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={editHabitTitle}
                            onChange={(e) => setEditHabitTitle(e.target.value)}
                            className="px-2.5 py-1 rounded bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateHabit(habit.id, { title: editHabitTitle });
                              setEditingHabitId(null);
                            }}
                            className="p-1 rounded bg-emerald-600 text-white cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingHabitId(null)}
                            className="p-1 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div>
                          <p className="font-medium text-slate-900 dark:text-slate-100">
                            {habit.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                            {habit.category} · Target {habit.targetDaysPerWeek} days/wk
                          </p>
                        </div>
                      )}
                    </td>

                    {last7Dates.map((iso) => {
                      const done = habit.completedDates.includes(iso);
                      return (
                        <td key={iso} className="py-3 px-2 text-center">
                          <button
                            type="button"
                            onClick={() => onToggleHabitDate(habit.id, iso)}
                            aria-label={`Toggle ${habit.title} on ${iso}`}
                            className={`w-7 h-7 rounded-md inline-flex items-center justify-center border transition-colors cursor-pointer ${
                              done
                                ? 'bg-indigo-600 border-indigo-600 text-white'
                                : 'border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                            }`}
                          >
                            {done && <Check className="w-3.5 h-3.5" />}
                          </button>
                        </td>
                      );
                    })}

                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                      {pct}%
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
                        <Flame className="w-3.5 h-3.5" />
                        {habit.streak}d
                      </span>
                    </td>
                    <td className="py-3 pl-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingHabitId(habit.id);
                          setEditHabitTitle(habit.title);
                        }}
                        className="p-1.5 text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                        aria-label={`Edit ${habit.title}`}
                      >
                        <Edit3 className="w-4 h-4 inline" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteHabit(habit.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                        aria-label={`Delete ${habit.title}`}
                      >
                        <Trash2 className="w-4 h-4 inline" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Study Goals Section */}
      <section className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-6">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Study Goals (Daily, Weekly &amp; Monthly Targets)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Completed Pomodoro sessions automatically add focus hours toward active study goals
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!goalTitle.trim()) return;
            onCreateGoal({
              title: goalTitle.trim(),
              period: goalPeriod,
              targetHours: goalTargetHours,
              deadline: goalDeadline,
            });
            setGoalTitle('');
          }}
          className="grid grid-cols-1 sm:grid-cols-12 gap-3"
        >
          <input
            type="text"
            value={goalTitle}
            onChange={(e) => setGoalTitle(e.target.value)}
            placeholder="Define target study goal (e.g. Complete 20h Algorithm Revision)"
            className="sm:col-span-5 px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100"
          />
          <select
            value={goalPeriod}
            onChange={(e) => setGoalPeriod(e.target.value as 'Daily' | 'Weekly' | 'Monthly')}
            className="sm:col-span-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100"
          >
            <option value="Daily">Daily</option>
            <option value="Weekly">Weekly</option>
            <option value="Monthly">Monthly</option>
          </select>
          <input
            type="number"
            min={0.5}
            step={0.5}
            value={goalTargetHours}
            onChange={(e) => setGoalTargetHours(Number(e.target.value))}
            className="sm:col-span-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
            title="Target hours"
          />
          <input
            type="date"
            value={goalDeadline}
            onChange={(e) => setGoalDeadline(e.target.value)}
            className="sm:col-span-3 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
          />
          <div className="sm:col-span-12 flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
            >
              <Target className="w-4 h-4" />
              <span>Set Study Goal</span>
            </button>
          </div>
        </form>

        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {goals.map((goal) => {
            const pct = Math.min(100, Math.round((goal.loggedHours / goal.targetHours) * 100));
            return (
              <div key={goal.id} className="py-4 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {goal.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {goal.period} Goal · Target date {goal.deadline} ·{' '}
                      {goal.completed ? 'Completed' : 'In Progress'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                      {goal.loggedHours}h / {goal.targetHours}h ({pct}%)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateGoalHours(goal.id, Number((goal.loggedHours + 0.5).toFixed(2)))
                      }
                      className="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 hover:opacity-80 cursor-pointer"
                    >
                      +0.5h
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteGoal(goal.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                      aria-label={`Delete ${goal.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    style={{ width: `${pct}%` }}
                    className={`h-full transition-all duration-200 ${
                      goal.completed ? 'bg-emerald-600' : 'bg-indigo-600 dark:bg-indigo-500'
                    }`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
