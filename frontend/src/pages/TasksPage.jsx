import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Calendar,
  CheckCircle2,
  CheckSquare,
  Circle,
  Edit3,
  Kanban,
  List,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { tasksApi } from "../api/services";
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

const EMPTY_FORM = {
  title: "",
  description: "",
  dueDate: "",
  priority: "Medium",
  category: "General",
  status: "To Do",
};

const PRIORITY_BADGE = {
  High: "rose",
  Medium: "amber",
  Low: "sky",
};

const PRIORITY_BORDER = {
  High: "border-l-rose-500",
  Medium: "border-l-amber-500",
  Low: "border-l-sky-500",
};

const STATUS_BADGE = {
  "To Do": "slate",
  "In Progress": "indigo",
  Completed: "emerald",
};

const BOARD_COLUMNS = [
  { status: "To Do", label: "To Do", dot: "bg-slate-400" },
  { status: "In Progress", label: "In Progress", dot: "bg-indigo-500" },
  { status: "Completed", label: "Completed", dot: "bg-emerald-500" },
];

function toDateTimeLocal(isoString) {
  if (!isoString) return "";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export default function TasksPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [tasks, setTasks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [viewMode, setViewMode] = useState("list");

  // Filters & Sorting
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [sortBy, setSortBy] = useState("dueDate");
  const [order, setOrder] = useState("asc");

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadTasks = useCallback(async () => {
    try {
      setError("");
      const data = await tasksApi.list({
        search: search.trim() || undefined,
        status: statusFilter,
        priority: priorityFilter,
        category: categoryFilter,
        sortBy,
        order,
      });
      setTasks(data.tasks || []);
      setCategories(data.categories || []);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load tasks."));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, priorityFilter, categoryFilter, sortBy, order]);

  useEffect(() => {
    const t = setTimeout(loadTasks, 180);
    return () => clearTimeout(t);
  }, [loadTasks]);

  const openCreateModal = useCallback((defaultStatus = "To Do") => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, status: defaultStatus });
    setModalOpen(true);
  }, []);

  useEffect(() => {
    if (searchParams.get("new") === "1") {
      openCreateModal();
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, openCreateModal]);

  const openEditModal = (task) => {
    setEditingId(task._id);
    setForm({
      title: task.title || "",
      description: task.description || "",
      dueDate: toDateTimeLocal(task.dueDate),
      priority: task.priority || "Medium",
      category: task.category || "General",
      status: task.status || "To Do",
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    setError("");

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      dueDate: form.dueDate ? new Date(form.dueDate).toISOString() : null,
      priority: form.priority,
      category: form.category.trim() || "General",
      status: form.status,
    };

    try {
      if (editingId) {
        await tasksApi.update(editingId, payload);
      } else {
        await tasksApi.create(payload);
      }
      setModalOpen(false);
      await loadTasks();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to save task."));
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (id) => {
    try {
      await tasksApi.toggle(id);
      await loadTasks();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleStatusChange = async (id, nextStatus) => {
    try {
      await tasksApi.update(id, { status: nextStatus });
      await loadTasks();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDelete = async (id) => {
    try {
      await tasksApi.remove(id);
      await loadTasks();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const now = new Date();
  const counts = {
    All: tasks.length,
    "To Do": tasks.filter((t) => t.status === "To Do").length,
    "In Progress": tasks.filter((t) => t.status === "In Progress").length,
    Completed: tasks.filter((t) => t.status === "Completed").length,
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Task Management
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Organize, filter, prioritize, and track your work in List or Board view.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                viewMode === "list"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-300"
              }`}
            >
              <List className="h-3.5 w-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode("board")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                viewMode === "board"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-300"
              }`}
            >
              <Kanban className="h-3.5 w-3.5" />
              Board
            </button>
          </div>

          <Button onClick={() => openCreateModal()}>
            <Plus className="h-4 w-4" />
            New Task
          </Button>
        </div>
      </div>

      <AlertBanner message={error} onDismiss={() => setError("")} />

      {/* Quick Status Tabs */}
      <div className="flex flex-wrap gap-2">
        {["All", "To Do", "In Progress", "Completed"].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
              statusFilter === st
                ? "bg-indigo-600 text-white shadow-xs"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
            }`}
          >
            {st}
            {statusFilter === "All" && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                  statusFilter === st
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                }`}
              >
                {counts[st]}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Search, Filters & Sorting */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search tasks by title or notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="All">All Statuses</option>
            <option value="To Do">To Do</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="All">All Priorities</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="All">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={`${sortBy}:${order}`}
            onChange={(e) => {
              const [sb, ord] = e.target.value.split(":");
              setSortBy(sb);
              setOrder(ord);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="dueDate:asc">Due Date (Earliest)</option>
            <option value="dueDate:desc">Due Date (Latest)</option>
            <option value="priority:desc">Priority (High → Low)</option>
            <option value="priority:asc">Priority (Low → High)</option>
            <option value="createdAt:desc">Newest Created</option>
          </select>
        </div>
      </Card>

      {/* Task Content */}
      {loading ? (
        <LoadingSpinner label="Loading tasks..." />
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No tasks match your filters"
          description="Create a new task or adjust your search and filter options."
          action={
            <Button onClick={() => openCreateModal()}>
              <Plus className="h-4 w-4" />
              Create your first task
            </Button>
          }
        />
      ) : viewMode === "board" ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {BOARD_COLUMNS.map((col) => {
            const colTasks = tasks.filter((t) => t.status === col.status);
            return (
              <div
                key={col.status}
                className="flex flex-col rounded-2xl border border-slate-200/80 bg-slate-100/60 p-3.5 dark:border-slate-800 dark:bg-slate-900/50"
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${col.dot}`} />
                    <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                      {col.label}
                    </h3>
                    <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {colTasks.length}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => openCreateModal(col.status)}
                    className="rounded-lg p-1 text-slate-500 hover:bg-white hover:text-indigo-600 dark:hover:bg-slate-800 cursor-pointer"
                    title={`Add task to ${col.label}`}
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <div className="space-y-3">
                  {colTasks.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-400 dark:border-slate-800">
                      No tasks in {col.label}
                    </p>
                  ) : (
                    colTasks.map((task) => {
                      const isOverdue =
                        task.status !== "Completed" &&
                        task.dueDate &&
                        new Date(task.dueDate) < now;
                      return (
                        <Card
                          key={task._id}
                          hover
                          className={`border-l-4 ${PRIORITY_BORDER[task.priority] || ""} p-3.5`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <h4
                              className={`text-sm font-semibold ${
                                task.status === "Completed"
                                  ? "line-through text-slate-400"
                                  : "text-slate-900 dark:text-white"
                              }`}
                            >
                              {task.title}
                            </h4>
                            <Badge color={PRIORITY_BADGE[task.priority] || "slate"}>
                              {task.priority}
                            </Badge>
                          </div>

                          {task.description && (
                            <p className="mt-1.5 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                              {task.description}
                            </p>
                          )}

                          <div className="mt-3 flex flex-wrap items-center gap-1.5">
                            <Badge color="slate">{task.category}</Badge>
                            {isOverdue && <Badge color="rose">Overdue</Badge>}
                          </div>

                          {task.dueDate && (
                            <p className="mt-2 flex items-center gap-1 text-[11px] text-slate-400">
                              <Calendar className="h-3 w-3" />
                              {new Date(task.dueDate).toLocaleString([], {
                                month: "short",
                                day: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </p>
                          )}

                          <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                            <select
                              value={task.status}
                              onChange={(e) => handleStatusChange(task._id, e.target.value)}
                              className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            >
                              <option value="To Do">To Do</option>
                              <option value="In Progress">In Progress</option>
                              <option value="Completed">Completed</option>
                            </select>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditModal(task)}
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                aria-label="Edit task"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(task._id)}
                                className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
                                aria-label="Delete task"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </Card>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3">
          {tasks.map((task) => {
            const isCompleted = task.status === "Completed";
            const isOverdue =
              !isCompleted && task.dueDate && new Date(task.dueDate) < now;

            return (
              <Card
                key={task._id}
                hover
                className={`flex flex-col justify-between gap-4 border-l-4 ${
                  PRIORITY_BORDER[task.priority] || ""
                } p-4 sm:flex-row sm:items-center`}
              >
                <div className="flex min-w-0 flex-1 items-start gap-3.5">
                  <button
                    type="button"
                    onClick={() => handleToggle(task._id)}
                    className="mt-0.5 shrink-0 cursor-pointer"
                    aria-label={isCompleted ? "Mark incomplete" : "Mark complete"}
                  >
                    {isCompleted ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                    ) : (
                      <Circle className="h-5 w-5 text-slate-300 transition hover:text-indigo-500 dark:text-slate-600" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3
                        className={`text-sm font-semibold sm:text-base ${
                          isCompleted
                            ? "line-through text-slate-400"
                            : "text-slate-900 dark:text-white"
                        }`}
                      >
                        {task.title}
                      </h3>
                      <Badge color={PRIORITY_BADGE[task.priority] || "slate"}>
                        {task.priority}
                      </Badge>
                      <Badge color={STATUS_BADGE[task.status] || "slate"}>
                        {task.status}
                      </Badge>
                      <Badge color="slate">{task.category}</Badge>
                      {isOverdue && <Badge color="rose">Overdue</Badge>}
                    </div>

                    {task.description && (
                      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {task.description}
                      </p>
                    )}

                    {task.dueDate && (
                      <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <Calendar className="h-3.5 w-3.5" />
                        Due{" "}
                        {new Date(task.dueDate).toLocaleString([], {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => openEditModal(task)}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                    onClick={() => handleDelete(task._id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit Task" : "Create New Task"}
        subtitle="Set priority, category, status, and due schedule."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Task Title"
            placeholder="e.g. Finish project architecture report"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
          />

          <Textarea
            label="Description"
            rows={3}
            placeholder="Optional notes or subtasks..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Due Date & Time"
              type="datetime-local"
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
            />

            <Input
              label="Category"
              placeholder="Work, Study, Personal..."
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Priority"
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
            >
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </Select>

            <Select
              label="Status"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option value="To Do">To Do</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </Select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editingId ? "Save Changes" : "Create Task"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
