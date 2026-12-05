import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Calendar, CheckCircle2, Circle, Edit3, Plus, Target, Trash2, X } from "lucide-react";
import { goalsApi } from "../api/services";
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
  ProgressRing,
  Select,
  Textarea,
} from "../components/common/UI";

const STATUS_BADGE = {
  Active: "indigo",
  Completed: "emerald",
  Paused: "amber",
};

function toDateInput(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

export default function GoalsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [goals, setGoals] = useState([]);
  const [statusFilter, setStatusFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [newMilestoneText, setNewMilestoneText] = useState("");
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "Personal",
    targetDate: "",
    progress: 0,
    status: "Active",
    milestones: [],
  });

  const loadGoals = useCallback(async () => {
    try {
      setError("");
      const res = await goalsApi.list({ status: statusFilter });
      setGoals(res.goals || []);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load goals."));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadGoals();
  }, [loadGoals]);

  const openCreateModal = useCallback(() => {
    setEditingId(null);
    setNewMilestoneText("");
    setForm({
      title: "",
      description: "",
      category: "Personal",
      targetDate: "",
      progress: 0,
      status: "Active",
      milestones: [],
    });
    setModalOpen(true);
  }, []);

  useEffect(() => {
    if (searchParams.get("new") === "1") {
      openCreateModal();
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, openCreateModal]);

  const openEditModal = (goal) => {
    setEditingId(goal._id);
    setNewMilestoneText("");
    setForm({
      title: goal.title || "",
      description: goal.description || "",
      category: goal.category || "Personal",
      targetDate: toDateInput(goal.targetDate),
      progress: goal.progress ?? 0,
      status: goal.status || "Active",
      milestones: (goal.milestones || []).map((m) => ({
        title: m.title,
        completed: Boolean(m.completed),
      })),
    });
    setModalOpen(true);
  };

  const handleAddMilestone = () => {
    if (!newMilestoneText.trim()) return;
    setForm((prev) => ({
      ...prev,
      milestones: [...prev.milestones, { title: newMilestoneText.trim(), completed: false }],
    }));
    setNewMilestoneText("");
  };

  const handleRemoveMilestone = (idx) => {
    setForm((prev) => ({
      ...prev,
      milestones: prev.milestones.filter((_, i) => i !== idx),
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    setError("");

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category.trim() || "Personal",
      targetDate: form.targetDate ? new Date(form.targetDate).toISOString() : null,
      progress: Number(form.progress),
      status: form.status,
      milestones: form.milestones,
    };

    try {
      if (editingId) {
        await goalsApi.update(editingId, payload);
      } else {
        await goalsApi.create(payload);
      }
      setModalOpen(false);
      await loadGoals();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to save goal."));
    } finally {
      setSaving(false);
    }
  };

  const handleProgressChange = async (goalId, newProgress) => {
    try {
      await goalsApi.updateProgress(goalId, Math.max(0, Math.min(100, newProgress)));
      await loadGoals();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleToggleCardMilestone = async (goal, idx) => {
    const updatedMilestones = (goal.milestones || []).map((m, i) =>
      i === idx ? { title: m.title, completed: !m.completed } : { title: m.title, completed: m.completed }
    );
    const doneCount = updatedMilestones.filter((m) => m.completed).length;
    const autoProgress =
      updatedMilestones.length > 0
        ? Math.round((doneCount / updatedMilestones.length) * 100)
        : goal.progress;

    try {
      await goalsApi.update(goal._id, {
        milestones: updatedMilestones,
        progress: autoProgress,
        status: autoProgress >= 100 ? "Completed" : "Active",
      });
      await loadGoals();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDelete = async (goalId) => {
    try {
      await goalsApi.remove(goalId);
      await loadGoals();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const avgProgress =
    goals.length > 0
      ? Math.round(goals.reduce((acc, g) => acc + (g.progress || 0), 0) / goals.length)
      : 0;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Goal Management
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Define milestones, monitor progress percentages, and reach your targets.
          </p>
        </div>
        <Button onClick={openCreateModal}>
          <Plus className="h-4 w-4" />
          New Goal
        </Button>
      </div>

      <AlertBanner message={error} onDismiss={() => setError("")} />

      {/* Summary Strip */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Goals Shown</p>
          <p className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
            {goals.length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Active</p>
          <p className="mt-1 font-display text-2xl font-bold text-indigo-600 dark:text-indigo-400">
            {goals.filter((g) => g.status === "Active").length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Completed</p>
          <p className="mt-1 font-display text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {goals.filter((g) => g.status === "Completed").length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Average Progress</p>
          <p className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
            {avgProgress}%
          </p>
        </Card>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {["All", "Active", "Completed", "Paused"].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`rounded-xl px-4 py-2 text-sm font-medium transition cursor-pointer ${
              statusFilter === st
                ? "bg-indigo-600 text-white shadow-xs"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading goals..." />
      ) : goals.length === 0 ? (
        <EmptyState
          icon={Target}
          title="No goals found"
          description="Set a meaningful target date and break your ambitions into measurable milestones."
          action={
            <Button onClick={openCreateModal}>
              <Plus className="h-4 w-4" />
              Create Goal
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {goals.map((goal) => {
            const isCompleted = goal.status === "Completed" || goal.progress >= 100;
            return (
              <Card key={goal._id} hover className="flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                      <ProgressRing
                        percentage={goal.progress}
                        size={54}
                        strokeWidth={5}
                        colorClass={
                          isCompleted
                            ? "text-emerald-500"
                            : "text-indigo-600 dark:text-indigo-400"
                        }
                      />
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                            {goal.title}
                          </h3>
                          <Badge color={STATUS_BADGE[goal.status] || "slate"}>
                            {goal.status}
                          </Badge>
                          <Badge color="slate">{goal.category}</Badge>
                        </div>
                        {goal.description && (
                          <p className="text-sm text-slate-500 dark:text-slate-400">
                            {goal.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => openEditModal(goal)}
                        aria-label="Edit goal"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                        onClick={() => handleDelete(goal._id)}
                        aria-label="Delete goal"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  {goal.targetDate && (
                    <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <Calendar className="h-3.5 w-3.5" />
                      Target date: {new Date(goal.targetDate).toLocaleDateString()}
                    </p>
                  )}

                  {/* Milestones Checklist */}
                  {goal.milestones?.length > 0 && (
                    <div className="mt-4 space-y-1.5 rounded-xl bg-slate-50/80 p-3 dark:bg-slate-800/50">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Milestones ({goal.milestones.filter((m) => m.completed).length}/
                        {goal.milestones.length})
                      </p>
                      {goal.milestones.map((m, idx) => (
                        <button
                          key={m._id || idx}
                          type="button"
                          onClick={() => handleToggleCardMilestone(goal, idx)}
                          className="flex w-full items-center gap-2 rounded-lg px-1.5 py-1 text-left text-xs transition hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
                        >
                          {m.completed ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                          ) : (
                            <Circle className="h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600" />
                          )}
                          <span
                            className={
                              m.completed
                                ? "line-through text-slate-400"
                                : "text-slate-700 dark:text-slate-200"
                            }
                          >
                            {m.title}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Progress Bar + Interactive Controls */}
                <div className="mt-5 space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isCompleted
                          ? "bg-emerald-500"
                          : "bg-gradient-to-r from-indigo-600 to-violet-500"
                      }`}
                      style={{ width: `${goal.progress}%` }}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleProgressChange(goal._id, goal.progress - 10)}
                        disabled={goal.progress <= 0}
                      >
                        -10%
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleProgressChange(goal._id, goal.progress + 10)}
                        disabled={goal.progress >= 100}
                      >
                        +10%
                      </Button>
                    </div>

                    {!isCompleted && (
                      <Button
                        variant="success"
                        size="sm"
                        onClick={() => handleProgressChange(goal._id, 100)}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Mark Completed
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create / Edit Goal Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit Goal" : "Create New Goal"}
        subtitle="Track measurable progress and optional milestones."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Goal Title"
            placeholder="e.g. Complete Full-Stack Capstone"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
          />

          <Textarea
            label="Description"
            rows={2}
            placeholder="Describe key deliverables or motivation..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Target Date"
              type="date"
              value={form.targetDate}
              onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
            />
            <Input
              label="Category"
              placeholder="Career, Health, Finance..."
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Progress ({form.progress}%)
              </label>
              <input
                type="range"
                min={0}
                max={100}
                value={form.progress}
                onChange={(e) => setForm({ ...form, progress: Number(e.target.value) })}
                className="w-full accent-indigo-600"
              />
            </div>

            <Select
              label="Status"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option value="Active">Active</option>
              <option value="Completed">Completed</option>
              <option value="Paused">Paused</option>
            </Select>
          </div>

          {/* Milestones Builder */}
          <div className="space-y-2 rounded-xl border border-slate-200 p-3 dark:border-slate-800">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Milestones (Optional)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Add a milestone step..."
                value={newMilestoneText}
                onChange={(e) => setNewMilestoneText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddMilestone();
                  }
                }}
                className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <Button type="button" variant="secondary" size="sm" onClick={handleAddMilestone}>
                Add
              </Button>
            </div>
            {form.milestones.length > 0 && (
              <div className="space-y-1.5 pt-1">
                {form.milestones.map((m, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs dark:bg-slate-800"
                  >
                    <span className="text-slate-700 dark:text-slate-200">{m.title}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveMilestone(idx)}
                      className="text-slate-400 hover:text-rose-500 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editingId ? "Save Changes" : "Create Goal"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
