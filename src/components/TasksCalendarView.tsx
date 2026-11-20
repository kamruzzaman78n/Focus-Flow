import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  Play,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { FocusSessionRecord, PriorityLevel, TaskItem } from '../types/models';

interface TaskManagerViewProps {
  tasks: TaskItem[];
  onCreateTask: (data: {
    title: string;
    description: string;
    priority: PriorityLevel;
    category: string;
    deadline: string;
  }) => void;
  onUpdateTask: (
    id: number,
    data: Partial<{
      title: string;
      description: string;
      priority: PriorityLevel;
      category: string;
      deadline: string;
      completed: boolean;
    }>
  ) => void;
  onDeleteTask: (id: number) => void;
  onStartFocusOnTask: (taskId: number) => void;
}

export const TaskManagerView: React.FC<TaskManagerViewProps> = ({
  tasks,
  onCreateTask,
  onUpdateTask,
  onDeleteTask,
  onStartFocusOnTask,
}) => {
  const todayIso = new Date().toISOString().slice(0, 10);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<PriorityLevel>('Medium');
  const [category, setCategory] = useState('Software Engineering');
  const [deadline, setDeadline] = useState(todayIso);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [priorityFilter, setPriorityFilter] = useState<'All' | PriorityLevel>('All');
  const [sortBy, setSortBy] = useState<'deadline' | 'priority' | 'created'>('deadline');

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editPriority, setEditPriority] = useState<PriorityLevel>('Medium');
  const [editCategory, setEditCategory] = useState('');
  const [editDeadline, setEditDeadline] = useState('');

  const priorityRank: Record<PriorityLevel, number> = {
    High: 3,
    Medium: 2,
    Low: 1,
  };

  const filteredTasks = useMemo(() => {
    return tasks
      .filter((t) => {
        if (statusFilter === 'pending' && t.completed) return false;
        if (statusFilter === 'completed' && !t.completed) return false;
        if (priorityFilter !== 'All' && t.priority !== priorityFilter) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          return (
            t.title.toLowerCase().includes(q) ||
            t.description.toLowerCase().includes(q) ||
            t.category.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'priority') {
          return priorityRank[b.priority] - priorityRank[a.priority];
        }
        if (sortBy === 'created') {
          return b.id - a.id;
        }
        return a.deadline.localeCompare(b.deadline);
      });
  }, [tasks, statusFilter, priorityFilter, searchQuery, sortBy]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onCreateTask({
      title: title.trim(),
      description: description.trim(),
      priority,
      category: category.trim() || 'General',
      deadline,
    });
    setTitle('');
    setDescription('');
  };

  const beginEdit = (task: TaskItem) => {
    setEditingId(task.id);
    setEditTitle(task.title);
    setEditPriority(task.priority);
    setEditCategory(task.category);
    setEditDeadline(task.deadline);
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          Task Manager
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
          Organize coursework, deadlines, and priority queues linked directly to Pomodoro sessions
        </p>
      </div>

      {/* Create Task Form */}
      <form
        onSubmit={handleSubmit}
        className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4"
      >
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Add Academic or Project Task
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-5">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Task Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Write Unit Tests for SQLite TaskDAO"
              className="w-full px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Category
            </label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Course / Module"
              className="w-full px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Priority
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as PriorityLevel)}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Deadline
            </label>
            <input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional notes, chapter references, or acceptance criteria..."
            className="flex-1 px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Create Task</span>
          </button>
        </div>
      </form>

      {/* Search, Filter & Sort Toolbar */}
      <section className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks by title, course, or notes..."
              className="w-full pl-9 pr-3.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Segmented Status Filter */}
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80">
              {(['all', 'pending', 'completed'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    statusFilter === st
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as 'All' | PriorityLevel)}
              aria-label="Filter by priority"
              className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200"
            >
              <option value="All">All Priorities</option>
              <option value="High">High Priority</option>
              <option value="Medium">Medium Priority</option>
              <option value="Low">Low Priority</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'deadline' | 'priority' | 'created')}
              aria-label="Sort tasks"
              className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200"
            >
              <option value="deadline">Sort: Nearest Deadline</option>
              <option value="priority">Sort: Highest Priority</option>
              <option value="created">Sort: Newest Created</option>
            </select>
          </div>
        </div>

        {/* Task List */}
        {filteredTasks.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
            No tasks match your current filter criteria.
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {filteredTasks.map((task) => {
              const isEditing = editingId === task.id;
              const isOverdue = !task.completed && task.deadline < todayIso;

              if (isEditing) {
                return (
                  <div
                    key={task.id}
                    className="py-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
                  >
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="md:col-span-5 px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
                    />
                    <input
                      type="text"
                      value={editCategory}
                      onChange={(e) => setEditCategory(e.target.value)}
                      className="md:col-span-3 px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
                    />
                    <select
                      value={editPriority}
                      onChange={(e) => setEditPriority(e.target.value as PriorityLevel)}
                      className="md:col-span-2 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                    >
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                    </select>
                    <div className="md:col-span-2 flex items-center justify-end gap-2">
                      <input
                        type="date"
                        value={editDeadline}
                        onChange={(e) => setEditDeadline(e.target.value)}
                        className="w-32 px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs font-mono text-slate-900 dark:text-slate-100"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateTask(task.id, {
                            title: editTitle,
                            category: editCategory,
                            priority: editPriority,
                            deadline: editDeadline,
                          });
                          setEditingId(null);
                        }}
                        className="p-1.5 rounded bg-emerald-600 text-white cursor-pointer"
                        title="Save changes"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="p-1.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer"
                        title="Cancel"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={task.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors px-2 rounded-lg"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => onUpdateTask(task.id, { completed: !task.completed })}
                      aria-label={`Toggle completion for ${task.title}`}
                      className={`mt-0.5 w-4.5 h-4.5 rounded border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                        task.completed
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-slate-300 dark:border-slate-600 hover:border-indigo-500'
                      }`}
                    >
                      {task.completed && <Check className="w-3 h-3" />}
                    </button>

                    <div className="min-w-0 space-y-0.5">
                      <p
                        className={`text-sm font-medium ${
                          task.completed
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {task.title}
                      </p>
                      {task.description && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                          {task.description}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums pt-0.5">
                        {task.priority === 'High' ? (
                          <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
                            <AlertTriangle className="w-3 h-3" />
                            High Priority
                          </span>
                        ) : (
                          <span>{task.priority} Priority</span>
                        )}
                        <span aria-hidden="true">·</span>
                        <span>{task.category}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            isOverdue ? 'text-rose-600 dark:text-rose-400 font-medium' : ''
                          }
                        >
                          {isOverdue ? `Overdue (${task.deadline})` : `Due ${task.deadline}`}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {task.linkedSessions} Pomodoro{task.linkedSessions === 1 ? '' : 's'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                    {!task.completed && (
                      <button
                        type="button"
                        onClick={() => onStartFocusOnTask(task.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 text-xs font-medium cursor-pointer whitespace-nowrap"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        <span>Focus</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => beginEdit(task)}
                      aria-label={`Edit ${task.title}`}
                      className="p-1.5 rounded text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTask(task.id)}
                      aria-label={`Delete ${task.title}`}
                      className="p-1.5 rounded text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

interface CalendarViewProps {
  tasks: TaskItem[];
  sessions: FocusSessionRecord[];
  onStartFocusOnTask: (taskId: number) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  tasks,
  sessions,
  onStartFocusOnTask,
}) => {
  const [viewMode, setViewMode] = useState<'daily' | 'weekly' | 'monthly'>('monthly');
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().slice(0, 10));

  const cursorDate = new Date(`${selectedDate}T12:00:00`);
  const year = cursorDate.getFullYear();
  const month = cursorDate.getMonth();

  const shiftCursor = (delta: number) => {
    const next = new Date(`${selectedDate}T12:00:00`);
    if (viewMode === 'daily') next.setDate(next.getDate() + delta);
    else if (viewMode === 'weekly') next.setDate(next.getDate() + delta * 7);
    else next.setMonth(next.getMonth() + delta);
    setSelectedDate(next.toISOString().slice(0, 10));
  };

  // Build month grid cells
  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthCells: Array<string | null> = [];
  for (let i = 0; i < firstDayOfMonth; i++) monthCells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    monthCells.push(iso);
  }

  // Build 7-day week around selectedDate
  const startOfWeek = new Date(`${selectedDate}T12:00:00`);
  startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
  const weekDates = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(startOfWeek);
    d.setDate(d.getDate() + i);
    return d.toISOString().slice(0, 10);
  });

  const selectedDayTasks = tasks.filter((t) => t.deadline === selectedDate);
  const selectedDaySessions = sessions.filter((s) => s.endedAt.slice(0, 10) === selectedDate);
  const completedTasksHistory = tasks.filter((t) => t.completed);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Study Calendar &amp; Schedule
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Inspect daily, weekly, and monthly deadlines alongside completed study sessions
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 w-fit">
          {(['daily', 'weekly', 'monthly'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setViewMode(mode)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium capitalize transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                viewMode === mode
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {mode} View
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Calendar Surface */}
        <div className="lg:col-span-8 p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {cursorDate.toLocaleDateString('en-US', {
                month: 'long',
                year: 'numeric',
                ...(viewMode === 'daily' ? { day: 'numeric', weekday: 'short' } : {}),
              })}
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => shiftCursor(-1)}
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:opacity-80 cursor-pointer"
                aria-label="Previous period"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setSelectedDate(new Date().toISOString().slice(0, 10))}
                className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => shiftCursor(1)}
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:opacity-80 cursor-pointer"
                aria-label="Next period"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {viewMode === 'monthly' && (
            <div>
              <div className="grid grid-cols-7 gap-2 text-center text-xs font-medium text-slate-500 dark:text-slate-400 pb-2">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div key={d}>{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-2">
                {monthCells.map((iso, idx) => {
                  if (!iso) {
                    return <div key={`empty-${idx}`} className="h-22 rounded-lg" />;
                  }
                  const dayTasks = tasks.filter((t) => t.deadline === iso);
                  const daySessions = sessions.filter((s) => s.endedAt.slice(0, 10) === iso);
                  const isSelected = iso === selectedDate;
                  return (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => setSelectedDate(iso)}
                      className={`h-22 p-2 rounded-lg border text-left flex flex-col justify-between transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-indigo-600 dark:border-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/30'
                          : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <span className="text-xs font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200">
                        {Number(iso.slice(8, 10))}
                      </span>
                      <div className="space-y-0.5 text-[11px] leading-tight">
                        {dayTasks.length > 0 && (
                          <div className="text-amber-600 dark:text-amber-400 font-medium truncate tabular-nums">
                            {dayTasks.length} {dayTasks.length === 1 ? 'deadline' : 'deadlines'}
                          </div>
                        )}
                        {daySessions.length > 0 && (
                          <div className="text-indigo-600 dark:text-indigo-400 truncate tabular-nums">
                            {daySessions.length} focus
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {viewMode === 'weekly' && (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {weekDates.map((iso) => {
                const dayTasks = tasks.filter((t) => t.deadline === iso);
                const daySessions = sessions.filter((s) => s.endedAt.slice(0, 10) === iso);
                return (
                  <div
                    key={iso}
                    onClick={() => setSelectedDate(iso)}
                    className="py-3.5 px-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50 dark:hover:bg-slate-800/40 rounded-lg cursor-pointer"
                  >
                    <div>
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', {
                          weekday: 'long',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {dayTasks.length > 0
                          ? dayTasks.map((t) => t.title).join(' · ')
                          : 'No task deadlines scheduled'}
                      </p>
                    </div>
                    <div className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400 shrink-0">
                      {daySessions.reduce((acc, s) => acc + s.actualMinutes, 0)}m logged
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {viewMode === 'daily' && (
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Scheduled Deadlines ({selectedDayTasks.length})
                </h3>
                {selectedDayTasks.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No deadlines due on {selectedDate}.
                  </p>
                ) : (
                  selectedDayTasks.map((t) => (
                    <div key={t.id} className="flex items-center justify-between text-sm py-1">
                      <span className="text-slate-900 dark:text-slate-100">{t.title}</span>
                      {!t.completed && (
                        <button
                          type="button"
                          onClick={() => onStartFocusOnTask(t.id)}
                          className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                        >
                          Start Focus
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>

              <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Logged Study Sessions ({selectedDaySessions.length})
                </h3>
                {selectedDaySessions.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No Pomodoro sessions recorded on this date.
                  </p>
                ) : (
                  selectedDaySessions.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 py-1 tabular-nums"
                    >
                      <span className="capitalize">{s.sessionType.replace('_', ' ')}</span>
                      <span className="font-mono">{s.actualMinutes} mins</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Selected Date Agenda + Completed History */}
        <div className="lg:col-span-4 space-y-6">
          <div className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Agenda for {selectedDate}
            </h2>
            {selectedDayTasks.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No task deadlines scheduled for this day. Click any date cell to inspect deadlines.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {selectedDayTasks.map((t) => (
                  <div key={t.id} className="py-2.5 space-y-1">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {t.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {t.priority} Priority · {t.category} ·{' '}
                      {t.completed ? 'Completed' : 'Pending'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Completed Task History
            </h2>
            {completedTasksHistory.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Completed tasks will appear here automatically.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {completedTasksHistory.slice(0, 5).map((t) => (
                  <div key={t.id} className="py-2 text-xs space-y-0.5">
                    <p className="font-medium text-slate-800 dark:text-slate-200">{t.title}</p>
                    <p className="text-slate-500 dark:text-slate-400 tabular-nums">
                      {t.category} · {t.linkedSessions} linked sessions
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
