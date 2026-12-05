import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Calendar as BigCalendar, dateFnsLocalizer } from "react-big-calendar";
import { format, getDay, parse, startOfWeek } from "date-fns";
import { enUS } from "date-fns/locale";
import "react-big-calendar/lib/css/react-big-calendar.css";
import { CalendarDays, Clock, MapPin, Plus, Trash2 } from "lucide-react";
import { eventsApi, tasksApi } from "../api/services";
import { getErrorMessage } from "../api/client";
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  Input,
  LoadingSpinner,
  Modal,
  Textarea,
} from "../components/common/UI";

const locales = { "en-US": enUS };
const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales,
});

function toDateTimeLocal(dateVal) {
  if (!dateVal) return "";
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function relativeDayLabel(dateStr) {
  const d = new Date(dateStr);
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startTarget = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diffDays = Math.round((startTarget - startToday) / 86400000);
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Tomorrow";
  if (diffDays > 1 && diffDays <= 7) return `In ${diffDays}d`;
  return d.toLocaleDateString([], { month: "short", day: "numeric" });
}

const EVENT_COLORS = ["#4f46e5", "#0ea5e9", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6"];

export default function CalendarPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [events, setEvents] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showEvents, setShowEvents] = useState(true);
  const [showTasks, setShowTasks] = useState(true);

  // Controlled calendar navigation
  const [view, setView] = useState("month");
  const [currentDate, setCurrentDate] = useState(new Date());

  // Event modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEventId, setEditingEventId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    startDate: "",
    endDate: "",
    allDay: false,
    category: "Schedule",
    color: "#4f46e5",
    location: "",
  });

  // Task preview modal
  const [selectedTask, setSelectedTask] = useState(null);

  const loadSchedule = useCallback(async () => {
    try {
      setError("");
      const [evRes, taskRes] = await Promise.all([eventsApi.list(), tasksApi.list()]);
      setEvents(evRes.events || []);
      setTasks(taskRes.tasks || []);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load calendar."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSchedule();
  }, [loadSchedule]);

  const openCreateModal = useCallback((slotStart, slotEnd) => {
    const start = slotStart ? new Date(slotStart) : new Date();
    const end =
      slotEnd && new Date(slotEnd) > start
        ? new Date(slotEnd)
        : new Date(start.getTime() + 60 * 60 * 1000);

    setEditingEventId(null);
    setForm({
      title: "",
      description: "",
      startDate: toDateTimeLocal(start),
      endDate: toDateTimeLocal(end),
      allDay: false,
      category: "Schedule",
      color: "#4f46e5",
      location: "",
    });
    setModalOpen(true);
  }, []);

  useEffect(() => {
    if (searchParams.get("new") === "1") {
      openCreateModal();
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, openCreateModal]);

  const calendarItems = useMemo(() => {
    const mappedEvents = showEvents
      ? events.map((ev) => ({
          id: ev._id,
          title: ev.title,
          start: new Date(ev.startDate),
          end: new Date(ev.endDate),
          allDay: Boolean(ev.allDay),
          kind: "event",
          color: ev.color || "#4f46e5",
          raw: ev,
        }))
      : [];

    const mappedTasks = showTasks
      ? tasks
          .filter((t) => t.dueDate)
          .map((t) => {
            const start = new Date(t.dueDate);
            const end = new Date(start.getTime() + 45 * 60 * 1000);
            return {
              id: `task-${t._id}`,
              title: `✓ ${t.title}`,
              start,
              end,
              allDay: false,
              kind: "task",
              color: t.status === "Completed" ? "#64748b" : "#0d9488",
              raw: t,
            };
          })
      : [];

    return [...mappedEvents, ...mappedTasks];
  }, [events, tasks, showEvents, showTasks]);

  const upcomingEvents = useMemo(() => {
    const now = new Date();
    return events
      .filter((e) => new Date(e.endDate) >= now)
      .sort((a, b) => new Date(a.startDate) - new Date(b.startDate))
      .slice(0, 6);
  }, [events]);

  const handleSelectEvent = (calItem) => {
    if (calItem.kind === "task") {
      setSelectedTask(calItem.raw);
      return;
    }
    const ev = calItem.raw;
    setEditingEventId(ev._id);
    setForm({
      title: ev.title || "",
      description: ev.description || "",
      startDate: toDateTimeLocal(ev.startDate),
      endDate: toDateTimeLocal(ev.endDate),
      allDay: Boolean(ev.allDay),
      category: ev.category || "Schedule",
      color: ev.color || "#4f46e5",
      location: ev.location || "",
    });
    setModalOpen(true);
  };

  const handleSaveEvent = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.startDate || !form.endDate) return;
    if (new Date(form.endDate) < new Date(form.startDate)) {
      setError("End date must be after or equal to start date.");
      return;
    }

    setSaving(true);
    setError("");
    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      startDate: new Date(form.startDate).toISOString(),
      endDate: new Date(form.endDate).toISOString(),
      allDay: form.allDay,
      category: form.category.trim() || "Schedule",
      color: form.color,
      location: form.location.trim(),
    };

    try {
      if (editingEventId) {
        await eventsApi.update(editingEventId, payload);
      } else {
        await eventsApi.create(payload);
      }
      setModalOpen(false);
      await loadSchedule();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to save event."));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEvent = async () => {
    if (!editingEventId) return;
    try {
      await eventsApi.remove(editingEventId);
      setModalOpen(false);
      await loadSchedule();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleToggleSelectedTask = async () => {
    if (!selectedTask) return;
    try {
      await tasksApi.toggle(selectedTask._id);
      setSelectedTask(null);
      await loadSchedule();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Calendar &amp; Scheduling
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Click any date slot to schedule an event or inspect tasks inline.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowEvents((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
              showEvents
                ? "border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300"
                : "border-slate-200 bg-white text-slate-500 dark:border-slate-800 dark:bg-slate-900"
            }`}
          >
            <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" />
            Events ({events.length})
          </button>

          <button
            type="button"
            onClick={() => setShowTasks((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
              showTasks
                ? "border-teal-200 bg-teal-50 text-teal-700 dark:border-teal-800 dark:bg-teal-500/15 dark:text-teal-300"
                : "border-slate-200 bg-white text-slate-500 dark:border-slate-800 dark:bg-slate-900"
            }`}
          >
            <span className="h-2.5 w-2.5 rounded-full bg-teal-600" />
            Tasks ({tasks.filter((t) => t.dueDate).length})
          </button>

          <Button onClick={() => openCreateModal()}>
            <Plus className="h-4 w-4" />
            New Event
          </Button>
        </div>
      </div>

      <AlertBanner message={error} onDismiss={() => setError("")} />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-4">
        <Card className="p-4 sm:p-5 xl:col-span-3">
          {loading ? (
            <LoadingSpinner label="Loading calendar..." />
          ) : (
            <BigCalendar
              localizer={localizer}
              events={calendarItems}
              startAccessor="start"
              endAccessor="end"
              view={view}
              onView={setView}
              date={currentDate}
              onNavigate={setCurrentDate}
              views={["month", "week", "day"]}
              selectable
              onSelectSlot={(slotInfo) => openCreateModal(slotInfo.start, slotInfo.end)}
              onSelectEvent={handleSelectEvent}
              eventPropGetter={(event) => ({
                style: {
                  backgroundColor: event.color || "#4f46e5",
                  color: "#ffffff",
                },
              })}
              style={{ height: 640 }}
            />
          )}
        </Card>

        {/* Upcoming Events Sidebar */}
        <div className="space-y-4">
          <Card className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Upcoming Events
              </h3>
              <CalendarDays className="h-4 w-4 text-indigo-500" />
            </div>

            {upcomingEvents.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No upcoming events scheduled. Click any slot on the calendar to add one.
              </p>
            ) : (
              <div className="space-y-3">
                {upcomingEvents.map((ev) => {
                  const start = new Date(ev.startDate);
                  const month = start.toLocaleDateString("en-US", { month: "short" });
                  const day = start.getDate();
                  return (
                    <button
                      key={ev._id}
                      type="button"
                      onClick={() => handleSelectEvent({ kind: "event", raw: ev })}
                      className="flex w-full items-center gap-3 rounded-xl border border-slate-100 p-3 text-left transition hover:border-indigo-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:border-indigo-900 dark:hover:bg-slate-800/60 cursor-pointer"
                    >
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
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {ev.title}
                          </p>
                          <Badge color="indigo" className="shrink-0 text-[10px]">
                            {relativeDayLabel(ev.startDate)}
                          </Badge>
                        </div>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                          <Clock className="h-3.5 w-3.5" />
                          {start.toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                        {ev.location && (
                          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400">
                            <MapPin className="h-3.5 w-3.5" />
                            {ev.location}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </Card>

          <Card className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Color Guide
            </p>
            <div className="mt-2.5 space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-sm bg-indigo-600" />
                Calendar Events
              </div>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-sm bg-teal-600" />
                Scheduled Tasks (Pending)
              </div>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-sm bg-slate-500" />
                Completed Tasks
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Create/Edit Event Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingEventId ? "Edit Event" : "Create Event"}
        subtitle="Add schedule timing, location, and color label."
      >
        <form onSubmit={handleSaveEvent} className="space-y-4">
          <Input
            label="Event Title"
            placeholder="e.g. Team Sprint Review"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
          />

          <Textarea
            label="Description"
            rows={2}
            placeholder="Agenda or event details..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Start Date & Time"
              type="datetime-local"
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              required
            />
            <Input
              label="End Date & Time"
              type="datetime-local"
              value={form.endDate}
              onChange={(e) => setForm({ ...form, endDate: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Category"
              placeholder="Meeting, Study, Personal..."
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            />
            <Input
              label="Location (optional)"
              placeholder="Room 204 or Zoom"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
          </div>

          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={form.allDay}
                onChange={(e) => setForm({ ...form, allDay: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
              All-day event
            </label>

            <div className="flex items-center gap-1.5">
              {EVENT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setForm({ ...form, color: c })}
                  className={`h-6 w-6 rounded-full transition cursor-pointer ${
                    form.color === c ? "ring-2 ring-slate-900 ring-offset-2 dark:ring-white" : ""
                  }`}
                  style={{ backgroundColor: c }}
                  aria-label={`Select color ${c}`}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            {editingEventId ? (
              <Button type="button" variant="danger" size="sm" onClick={handleDeleteEvent}>
                <Trash2 className="h-4 w-4" />
                Delete
              </Button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={saving}>
                {editingEventId ? "Save Changes" : "Create Event"}
              </Button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Scheduled Task Quick View Modal */}
      <Modal
        open={Boolean(selectedTask)}
        onClose={() => setSelectedTask(null)}
        title="Scheduled Task"
      >
        {selectedTask && (
          <div className="space-y-4">
            <div>
              <h4 className="text-lg font-semibold text-slate-900 dark:text-white">
                {selectedTask.title}
              </h4>
              {selectedTask.description && (
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {selectedTask.description}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge color="indigo">{selectedTask.status}</Badge>
              <Badge color="amber">{selectedTask.priority} Priority</Badge>
              <Badge color="slate">{selectedTask.category}</Badge>
            </div>
            <p className="text-xs text-slate-500">
              Due: {new Date(selectedTask.dueDate).toLocaleString()}
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => navigate("/tasks")}>
                Open in Tasks
              </Button>
              <Button onClick={handleToggleSelectedTask}>
                {selectedTask.status === "Completed" ? "Reopen Task" : "Mark Completed"}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
