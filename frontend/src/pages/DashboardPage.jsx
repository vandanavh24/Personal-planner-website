import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock,
  Flame,
  ListTodo,
  Plus,
  Sparkles,
  Target,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { dashboardApi, habitsApi, tasksApi } from "../api/services";
import { getErrorMessage } from "../api/client";
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  EmptyState,
  LoadingSpinner,
  ProgressRing,
} from "../components/common/UI";

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

const PRIORITY_COLORS = {
  High: "rose",
  Medium: "amber",
  Low: "sky",
};

export default function DashboardPage() {
  const { user } = useAuth();
  const { isDark } = useTheme();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Quick-add task state
  const [quickTitle, setQuickTitle] = useState("");
  const [quickPriority, setQuickPriority] = useState("Medium");
  const [quickDueDate, setQuickDueDate] = useState(() => {
    const now = new Date();
    now.setHours(18, 0, 0, 0);
    const pad = (n) => String(n).padStart(2, "0");
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T18:00`;
  });
  const [addingTask, setAddingTask] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      setError("");
      const res = await dashboardApi.get();
      setData(res.dashboard);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load dashboard data."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleQuickAdd = async (e) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    setAddingTask(true);
    setError("");
    try {
      await tasksApi.create({
        title: quickTitle.trim(),
        priority: quickPriority,
        dueDate: quickDueDate ? new Date(quickDueDate).toISOString() : null,
      });
      setQuickTitle("");
      await loadDashboard();
    } catch (err) {
      setError(getErrorMessage(err, "Could not add task."));
    } finally {
      setAddingTask(false);
    }
  };

  const handleToggleTask = async (taskId) => {
    try {
      await tasksApi.toggle(taskId);
      await loadDashboard();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleToggleHabit = async (habitId) => {
    try {
      await habitsApi.toggle(habitId);
      await loadDashboard();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading your workspace analytics..." />;
  }

  const summary = data?.summary || {};
  const todayLabel = new Date(data?.currentDate || Date.now()).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const taskCompletionPct =
    summary.totalTasks > 0
      ? Math.round((summary.completedTasks / summary.totalTasks) * 100)
      : 0;

  const tooltipStyle = {
    backgroundColor: isDark ? "#0f172a" : "#ffffff",
    borderColor: isDark ? "#334155" : "#e2e8f0",
    borderRadius: "0.75rem",
    color: isDark ? "#f8fafc" : "#0f172a",
    fontSize: "12px",
    boxShadow: "0 10px 25px -5px rgba(15, 23, 42, 0.15)",
  };

  const statCards = [
    {
      label: "Total Tasks",
      value: summary.totalTasks ?? 0,
      sub: `${summary.todayTasksCount ?? 0} due today`,
      icon: ListTodo,
      accent: "bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25",
      borderTop: "border-t-indigo-500",
    },
    {
      label: "Completed",
      value: summary.completedTasks ?? 0,
      sub: `${taskCompletionPct}% completion`,
      icon: CheckCircle2,
      accent: "bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/25",
      borderTop: "border-t-emerald-500",
    },
    {
      label: "Pending",
      value: summary.pendingTasks ?? 0,
      sub: `${summary.inProgressTasks ?? 0} in progress`,
      icon: Clock,
      accent: "bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-md shadow-amber-500/25",
      borderTop: "border-t-amber-500",
    },
    {
      label: "Overdue",
      value: summary.overdueTasks ?? 0,
      sub: summary.overdueTasks > 0 ? "Needs attention" : "All on track",
      icon: AlertTriangle,
      accent: "bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-md shadow-rose-500/25",
      borderTop: "border-t-rose-500",
    },
    {
      label: "Active Goals",
      value: summary.activeGoalsCount ?? 0,
      sub: `${summary.completedGoalsCount ?? 0} completed`,
      icon: Target,
      accent: "bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white shadow-md shadow-violet-500/25",
      borderTop: "border-t-violet-500",
    },
    {
      label: "Habit Rate Today",
      value: `${summary.habitCompletionRateToday ?? 0}%`,
      sub: `${summary.habitsCompletedToday ?? 0}/${summary.activeHabitsCount ?? 0} done`,
      icon: Flame,
      accent: "bg-gradient-to-br from-teal-500 to-cyan-600 text-white shadow-md shadow-teal-500/25",
      borderTop: "border-t-teal-500",
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <AlertBanner message={error} onDismiss={() => setError("")} />

      {/* Hero Welcome Banner & Quick Add */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-6 text-white shadow-xl shadow-indigo-500/20 sm:p-7">
        <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-35" />
        <div className="pointer-events-none absolute -top-20 -right-16 h-72 w-72 rounded-full bg-pink-400/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-sky-400/20 blur-3xl" />

        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="flex items-start gap-4 sm:items-center">
            <div className="hidden sm:block">
              <ProgressRing
                percentage={taskCompletionPct}
                size={68}
                strokeWidth={6}
                colorClass="text-emerald-300"
                trackClass="text-white/20"
                labelClass="text-white"
              />
            </div>
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-100 backdrop-blur-xs">
                <Sparkles className="h-3 w-3" />
                {todayLabel}
              </span>
              <h2 className="mt-2 font-display text-2xl font-bold sm:text-3xl">
                {getGreeting()}, {user?.name?.split(" ")[0] || "Planner"}
              </h2>
              <p className="mt-1 text-sm text-indigo-100/90">
                You have <strong>{summary.todayTasksCount ?? 0}</strong> task
                {summary.todayTasksCount === 1 ? "" : "s"} due today and{" "}
                <strong>{summary.upcomingEventsCount ?? 0}</strong> upcoming event
                {summary.upcomingEventsCount === 1 ? "" : "s"} this week.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/tasks"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-4 py-2.5 text-sm font-medium text-white backdrop-blur-xs ring-1 ring-white/20 transition hover:bg-white/25"
            >
              Manage Tasks
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/calendar"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-50"
            >
              <CalendarDays className="h-4 w-4" />
              Open Calendar
            </Link>
          </div>
        </div>

        {/* Quick-Add Task Command Bar */}
        <form
          onSubmit={handleQuickAdd}
          className="relative z-10 mt-6 flex flex-col gap-2.5 rounded-2xl border border-white/15 bg-white/10 p-3 backdrop-blur-md sm:flex-row sm:items-center"
        >
          <input
            type="text"
            placeholder="Quick-add a task for today..."
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
            className="flex-1 rounded-xl border border-white/20 bg-white/95 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <select
            value={quickPriority}
            onChange={(e) => setQuickPriority(e.target.value)}
            className="rounded-xl border border-white/20 bg-white/95 px-3 py-2.5 text-sm font-medium text-slate-800 focus:outline-none"
          >
            <option value="High">High Priority</option>
            <option value="Medium">Medium Priority</option>
            <option value="Low">Low Priority</option>
          </select>
          <input
            type="datetime-local"
            value={quickDueDate}
            onChange={(e) => setQuickDueDate(e.target.value)}
            className="rounded-xl border border-white/20 bg-white/95 px-3 py-2.5 text-sm text-slate-800 focus:outline-none"
          />
          <Button
            type="submit"
            loading={addingTask}
            className="shrink-0 bg-slate-900 text-white hover:bg-slate-800 shadow-sm"
          >
            <Plus className="h-4 w-4" />
            Add Task
          </Button>
        </form>
      </div>

      {/* Overdue Alert Strip */}
      {summary.overdueTasks > 0 && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50/80 px-4 py-3 text-sm text-rose-800 sm:flex-row sm:items-center dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4.5 w-4.5 shrink-0 text-rose-600 dark:text-rose-400" />
            <span>
              You have <strong>{summary.overdueTasks}</strong> overdue task
              {summary.overdueTasks === 1 ? "" : "s"} awaiting completion.
            </span>
          </div>
          <Link
            to="/tasks"
            className="text-xs font-semibold text-rose-700 underline hover:text-rose-900 dark:text-rose-300"
          >
            Review overdue tasks →
          </Link>
        </div>
      )}

      {/* KPI Stat Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.label} hover className={`border-t-2 ${card.borderTop} p-4`}>
              <div className="flex items-center justify-between">
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.accent}`}>
                  <Icon className="h-4.5 w-4.5" />
                </span>
              </div>
              <p className="mt-3 font-display text-2xl font-bold text-slate-900 dark:text-white">
                {card.value}
              </p>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {card.label}
              </p>
              {card.sub && (
                <p className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
                  {card.sub}
                </p>
              )}
            </Card>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Weekly Productivity
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tasks completed &amp; habits checked in over the last 7 days
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" />
                Tasks
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                Habits
              </span>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.weeklyProductivity || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.25} vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} stroke="#94a3b8" axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#94a3b8" axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar
                  dataKey="tasksCompleted"
                  name="Tasks Completed"
                  fill="#4f46e5"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="habitsCompleted"
                  name="Habits Done"
                  fill="#10b981"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Monthly Productivity Trend
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Weekly momentum across the past 4 weeks
              </p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.monthlyProductivity || []}>
                <defs>
                  <linearGradient id="tasksGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="habitsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.25} vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} stroke="#94a3b8" axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#94a3b8" axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area
                  type="monotone"
                  dataKey="tasksCompleted"
                  name="Tasks Completed"
                  stroke="#6366f1"
                  strokeWidth={2.5}
                  fill="url(#tasksGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="habitsCompleted"
                  name="Habit Check-ins"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  fill="url(#habitsGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Bottom Grid: Today's Tasks, Upcoming Events, Active Goals & Habits */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Today's Tasks */}
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Today&apos;s Tasks
            </h3>
            <Link
              to="/tasks"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
            >
              View all →
            </Link>
          </div>

          {!data?.todayTasks?.length ? (
            <EmptyState
              icon={CheckCircle2}
              title="No tasks scheduled for today"
              description="Use the quick-add bar above or open Tasks to plan your day."
            />
          ) : (
            <div className="space-y-2.5">
              {data.todayTasks.map((task) => {
                const done = task.status === "Completed";
                return (
                  <div
                    key={task._id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3 transition hover:border-indigo-200 hover:bg-slate-50/70 dark:border-slate-800 dark:hover:border-indigo-900 dark:hover:bg-slate-800/50"
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleTask(task._id)}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer"
                    >
                      {done ? (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                      ) : (
                        <Circle className="h-5 w-5 shrink-0 text-slate-300 transition hover:text-indigo-500 dark:text-slate-600" />
                      )}
                      <div className="min-w-0">
                        <p
                          className={`truncate text-sm font-medium ${
                            done
                              ? "line-through text-slate-400"
                              : "text-slate-800 dark:text-slate-100"
                          }`}
                        >
                          {task.title}
                        </p>
                        {task.dueDate && (
                          <p className="text-xs text-slate-400">
                            {new Date(task.dueDate).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                            {task.category ? ` · ${task.category}` : ""}
                          </p>
                        )}
                      </div>
                    </button>
                    <Badge color={PRIORITY_COLORS[task.priority] || "slate"}>
                      {task.priority}
                    </Badge>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Upcoming Events */}
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Upcoming Events
            </h3>
            <Link
              to="/calendar"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
            >
              Open calendar →
            </Link>
          </div>

          {!data?.upcomingEvents?.length ? (
            <EmptyState
              icon={CalendarDays}
              title="No upcoming events"
              description="Schedule meetings, deadlines, or study blocks on your calendar."
            />
          ) : (
            <div className="space-y-2.5">
              {data.upcomingEvents.map((ev) => {
                const start = new Date(ev.startDate);
                const month = start.toLocaleDateString("en-US", { month: "short" });
                const day = start.getDate();
                return (
                  <div
                    key={ev._id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3 transition hover:bg-slate-50/80 dark:border-slate-800 dark:hover:bg-slate-800/50"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl text-white shadow-xs"
                        style={{ backgroundColor: ev.color || "#4f46e5" }}
                      >
                        <span className="text-[9px] font-bold uppercase leading-none opacity-85">
                          {month}
                        </span>
                        <span className="font-display text-sm font-extrabold leading-tight">
                          {day}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                          {ev.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {start.toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                          {ev.location ? ` · ${ev.location}` : ""}
                        </p>
                      </div>
                    </div>
                    <Badge color="indigo">{ev.category}</Badge>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Active Goals */}
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Active Goals
            </h3>
            <Link
              to="/goals"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
            >
              Manage goals →
            </Link>
          </div>

          {!data?.activeGoals?.length ? (
            <EmptyState
              icon={Target}
              title="No active goals yet"
              description="Set personal milestones and track your progress visually."
            />
          ) : (
            <div className="space-y-3.5">
              {data.activeGoals.map((goal) => (
                <div
                  key={goal._id}
                  className="flex items-center gap-3.5 rounded-xl border border-slate-100 p-3 dark:border-slate-800"
                >
                  <ProgressRing percentage={goal.progress} size={46} strokeWidth={4.5} />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="truncate font-semibold text-slate-800 dark:text-slate-100">
                        {goal.title}
                      </span>
                      <Badge color="slate">{goal.category}</Badge>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-violet-500 transition-all duration-300"
                        style={{ width: `${goal.progress}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Daily Habits */}
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Today&apos;s Habits
            </h3>
            <Link
              to="/habits"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
            >
              Habit tracker →
            </Link>
          </div>

          {!data?.habitsSummary?.length ? (
            <EmptyState
              icon={Flame}
              title="No habits tracked yet"
              description="Build consistency by adding daily or weekly habits."
            />
          ) : (
            <div className="space-y-2.5">
              {data.habitsSummary.map((habit) => (
                <div
                  key={habit._id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3 transition hover:bg-slate-50/70 dark:border-slate-800 dark:hover:bg-slate-800/50"
                >
                  <button
                    type="button"
                    onClick={() => handleToggleHabit(habit._id)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer"
                  >
                    {habit.completedToday ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                    ) : (
                      <Circle className="h-5 w-5 shrink-0 text-slate-300 dark:text-slate-600" />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">
                        {habit.name}
                      </p>
                      <p className="text-xs text-slate-400">
                        🔥 {habit.currentStreak} day streak · {habit.weeklyRate}% this week
                      </p>
                    </div>
                  </button>
                  <Badge color={habit.completedToday ? "emerald" : "slate"}>
                    {habit.completedToday ? "Done" : "Pending"}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
