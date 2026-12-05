import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Check, Edit3, Flame, History, Plus, Trash2, Trophy } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { habitsApi } from "../api/services";
import { useTheme } from "../context/ThemeContext";
import { getErrorMessage } from "../api/client";
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  LoadingSpinner,
  Modal,
  Select,
  Textarea,
} from "../components/common/UI";

const HABIT_COLORS = ["#10b981", "#4f46e5", "#0ea5e9", "#f59e0b", "#ec4899", "#8b5cf6"];

function getLastNDays(n) {
  const days = [];
  const today = new Date();
  for (let i = n - 1; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    days.push({
      dateKey: `${y}-${m}-${day}`,
      shortDay: d.toLocaleDateString("en-US", { weekday: "short" }),
      dayNum: d.getDate(),
      isToday: i === 0,
    });
  }
  return days;
}

export default function HabitsPage() {
  const { isDark } = useTheme();
  const [searchParams, setSearchParams] = useSearchParams();
  const [habits, setHabits] = useState([]);
  const [stats, setStats] = useState({ weeklySeries: [], monthlySeries: [], totalCompletions: 0 });
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [chartMode, setChartMode] = useState("weekly");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    description: "",
    frequency: "daily",
    targetDaysPerWeek: 7,
    category: "Wellness",
    color: "#10b981",
  });

  const last7Days = useMemo(() => getLastNDays(7), []);
  const last28Days = useMemo(() => getLastNDays(28), []);

  const loadData = useCallback(async () => {
    try {
      setError("");
      const [habitsRes, historyRes] = await Promise.all([
        habitsApi.list(),
        habitsApi.history({ limit: 30 }),
      ]);
      setHabits(habitsRes.habits || []);
      setStats(habitsRes.stats || { weeklySeries: [], monthlySeries: [], totalCompletions: 0 });
      setHistory(historyRes.history || []);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load habits."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateModal = useCallback(() => {
    setEditingId(null);
    setForm({
      name: "",
      description: "",
      frequency: "daily",
      targetDaysPerWeek: 7,
      category: "Wellness",
      color: "#10b981",
    });
    setModalOpen(true);
  }, []);

  useEffect(() => {
    if (searchParams.get("new") === "1") {
      openCreateModal();
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, openCreateModal]);

  const openEditModal = (habit) => {
    setEditingId(habit._id);
    setForm({
      name: habit.name || "",
      description: habit.description || "",
      frequency: habit.frequency || "daily",
      targetDaysPerWeek: habit.targetDaysPerWeek || 7,
      category: habit.category || "Wellness",
      color: habit.color || "#10b981",
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    setError("");
    try {
      const payload = {
        ...form,
        name: form.name.trim(),
        description: form.description.trim(),
        targetDaysPerWeek: Number(form.targetDaysPerWeek),
      };
      if (editingId) {
        await habitsApi.update(editingId, payload);
      } else {
        await habitsApi.create(payload);
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to save habit."));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleDay = async (habitId, dateKey) => {
    try {
      await habitsApi.toggle(habitId, { dateKey });
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDelete = async (id) => {
    try {
      await habitsApi.remove(id);
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const bestOverallStreak = habits.reduce((max, h) => Math.max(max, h.bestStreak || 0), 0);
  const completedTodayCount = habits.filter((h) => h.completedToday).length;

  const tooltipStyle = {
    backgroundColor: isDark ? "#0f172a" : "#ffffff",
    borderColor: isDark ? "#334155" : "#e2e8f0",
    borderRadius: "0.75rem",
    color: isDark ? "#f8fafc" : "#0f172a",
    fontSize: "12px",
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Habit Tracker
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Track daily consistency, build streaks, and inspect your 28-day heatmap.
          </p>
        </div>
        <Button onClick={openCreateModal}>
          <Plus className="h-4 w-4" />
          New Habit
        </Button>
      </div>

      <AlertBanner message={error} onDismiss={() => setError("")} />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card hover className="border-t-2 border-t-emerald-500 p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Completed Today
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
            {completedTodayCount} / {habits.length}
          </p>
        </Card>
        <Card hover className="border-t-2 border-t-amber-500 p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Best Streak
            </p>
            <Trophy className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
            {bestOverallStreak} days
          </p>
        </Card>
        <Card hover className="border-t-2 border-t-indigo-500 p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Check-ins Logged
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
            {stats.totalCompletions || 0}
          </p>
        </Card>
      </div>

      {/* Habits List, 7-Day Matrix & 28-Day Consistency Heatmap */}
      {loading ? (
        <LoadingSpinner label="Loading your habits..." />
      ) : habits.length === 0 ? (
        <EmptyState
          icon={Flame}
          title="No habits added yet"
          description="Create your first daily habit to begin tracking streaks and weekly completion stats."
          action={
            <Button onClick={openCreateModal}>
              <Plus className="h-4 w-4" />
              Create Habit
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {habits.map((habit) => {
            const completedSet = new Set(habit.completedDates || []);
            return (
              <Card
                key={habit._id}
                hover
                className={`p-5 ${
                  habit.completedToday
                    ? "border-emerald-200/90 bg-emerald-50/30 dark:border-emerald-900/50 dark:bg-emerald-950/15"
                    : ""
                }`}
              >
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: habit.color || "#10b981" }}
                      />
                      <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                        {habit.name}
                      </h3>
                      <Badge color="slate">{habit.category}</Badge>
                      <Badge color="amber">
                        <Flame className="h-3 w-3" />
                        {habit.currentStreak}d streak (best {habit.bestStreak}d)
                      </Badge>
                    </div>
                    {habit.description && (
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        {habit.description}
                      </p>
                    )}
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Weekly target: {habit.weeklyCompletions}/{habit.targetDaysPerWeek} days (
                      {habit.weeklyRate}%) · Monthly rate: {habit.monthlyRate}%
                    </p>

                    {/* 28-Day Consistency Strip */}
                    <div className="flex flex-wrap items-center gap-1 pt-1" title="Last 28 days">
                      {last28Days.map((d) => {
                        const done = completedSet.has(d.dateKey);
                        return (
                          <span
                            key={d.dateKey}
                            title={`${d.dateKey}: ${done ? "Completed" : "Missed"}`}
                            className={`h-2.5 w-2.5 rounded-[3px] transition ${
                              done ? "" : "bg-slate-200 dark:bg-slate-800"
                            }`}
                            style={done ? { backgroundColor: habit.color || "#10b981" } : undefined}
                          />
                        );
                      })}
                    </div>
                  </div>

                  {/* 7-Day Interactive Check-In Grid */}
                  <div className="flex flex-wrap items-center gap-2">
                    {last7Days.map((day) => {
                      const done = completedSet.has(day.dateKey);
                      return (
                        <button
                          key={day.dateKey}
                          type="button"
                          onClick={() => handleToggleDay(habit._id, day.dateKey)}
                          title={`${habit.name} — ${day.dateKey}`}
                          className={`flex h-12 w-11 flex-col items-center justify-center rounded-xl border text-xs font-medium transition cursor-pointer ${
                            done
                              ? "border-transparent text-white shadow-xs"
                              : day.isToday
                                ? "border-indigo-300 bg-indigo-50/60 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-700 dark:bg-indigo-950/30 dark:text-indigo-300"
                                : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          }`}
                          style={done ? { backgroundColor: habit.color || "#10b981" } : undefined}
                        >
                          <span className="text-[10px] opacity-80">{day.shortDay}</span>
                          {done ? (
                            <Check className="mt-0.5 h-3.5 w-3.5" />
                          ) : (
                            <span className="mt-0.5 text-xs font-semibold">{day.dayNum}</span>
                          )}
                        </button>
                      );
                    })}

                    <div className="ml-2 flex items-center gap-1">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => openEditModal(habit)}
                        aria-label="Edit habit"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                        onClick={() => handleDelete(habit._id)}
                        aria-label="Delete habit"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Analytics + History */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Habit Completion Statistics
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {chartMode === "weekly" ? "Last 7 days" : "Last 30 days"} check-ins
              </p>
            </div>
            <div className="flex rounded-xl border border-slate-200 p-0.5 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setChartMode("weekly")}
                className={`rounded-lg px-3 py-1 text-xs font-semibold cursor-pointer ${
                  chartMode === "weekly"
                    ? "bg-indigo-600 text-white"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                Weekly
              </button>
              <button
                type="button"
                onClick={() => setChartMode("monthly")}
                className={`rounded-lg px-3 py-1 text-xs font-semibold cursor-pointer ${
                  chartMode === "monthly"
                    ? "bg-indigo-600 text-white"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                Monthly
              </button>
            </div>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartMode === "weekly" ? stats.weeklySeries : stats.monthlySeries}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.25} vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#94a3b8" axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="#94a3b8" axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar
                  dataKey="completions"
                  name="Completions"
                  fill="#10b981"
                  radius={[5, 5, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Completion History
            </h3>
            <History className="h-4 w-4 text-slate-400" />
          </div>

          {history.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No completions logged yet.
            </p>
          ) : (
            <div className="max-h-60 space-y-2.5 overflow-y-auto pr-1">
              {history.map((item) => (
                <div
                  key={item._id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2 text-xs dark:border-slate-800"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: item.habit?.color || "#10b981" }}
                    />
                    <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                      {item.habit?.name || "Habit"}
                    </span>
                  </div>
                  <span className="shrink-0 text-slate-400">{item.dateKey}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Create / Edit Habit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit Habit" : "Create New Habit"}
        subtitle="Build lasting routines with daily or weekly check-ins."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Habit Name"
            placeholder="e.g. Morning 30-min walk"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />

          <Textarea
            label="Description"
            rows={2}
            placeholder="Why this habit matters..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Select
              label="Frequency"
              value={form.frequency}
              onChange={(e) => setForm({ ...form, frequency: e.target.value })}
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
            </Select>

            <Input
              label="Days / Week"
              type="number"
              min={1}
              max={7}
              value={form.targetDaysPerWeek}
              onChange={(e) => setForm({ ...form, targetDaysPerWeek: e.target.value })}
            />

            <Input
              label="Category"
              placeholder="Wellness, Study..."
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            />
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Color Accent
            </span>
            <div className="flex items-center gap-2">
              {HABIT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setForm({ ...form, color: c })}
                  className={`h-6 w-6 rounded-full cursor-pointer ${
                    form.color === c ? "ring-2 ring-slate-900 ring-offset-2 dark:ring-white" : ""
                  }`}
                  style={{ backgroundColor: c }}
                  aria-label={`Color ${c}`}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editingId ? "Save Changes" : "Create Habit"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
