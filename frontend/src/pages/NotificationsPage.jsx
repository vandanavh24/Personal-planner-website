import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  CheckCheck,
  CheckCircle2,
  Clock,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { notificationsApi } from "../api/services";
import { getErrorMessage } from "../api/client";
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  EmptyState,
  LoadingSpinner,
} from "../components/common/UI";

const TYPE_META = {
  overdue_task: {
    label: "Overdue Task",
    badge: "rose",
    icon: AlertTriangle,
    iconBg: "bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400",
  },
  task_reminder: {
    label: "Task Reminder",
    badge: "amber",
    icon: Clock,
    iconBg: "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400",
  },
  event_reminder: {
    label: "Event Reminder",
    badge: "indigo",
    icon: CalendarClock,
    iconBg: "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400",
  },
  system: {
    label: "System",
    badge: "slate",
    icon: Bell,
    iconBg: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  },
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState("");

  const loadNotifications = useCallback(async () => {
    try {
      setError("");
      const res = await notificationsApi.list({
        unreadOnly: filter === "unread" ? true : undefined,
      });
      setNotifications(res.notifications || []);
      setUnreadCount(res.unreadCount || 0);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load notifications."));
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      await notificationsApi.sync();
      await loadNotifications();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSyncing(false);
    }
  };

  const handleMarkRead = async (id) => {
    try {
      await notificationsApi.markRead(id);
      await loadNotifications();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationsApi.markAllRead();
      await loadNotifications();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDelete = async (id) => {
    try {
      await notificationsApi.remove(id);
      await loadNotifications();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Notifications &amp; Reminders
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            In-app reminders for upcoming tasks, scheduled events, and overdue items.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={handleSync} loading={syncing}>
            <RefreshCw className="h-4 w-4" />
            Check Reminders
          </Button>
          {unreadCount > 0 && (
            <Button onClick={handleMarkAllRead}>
              <CheckCheck className="h-4 w-4" />
              Mark All Read ({unreadCount})
            </Button>
          )}
        </div>
      </div>

      <AlertBanner message={error} onDismiss={() => setError("")} />

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setFilter("all")}
          className={`rounded-xl px-4 py-2 text-sm font-medium cursor-pointer ${
            filter === "all"
              ? "bg-indigo-600 text-white"
              : "border border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
          }`}
        >
          All History
        </button>
        <button
          type="button"
          onClick={() => setFilter("unread")}
          className={`rounded-xl px-4 py-2 text-sm font-medium cursor-pointer ${
            filter === "unread"
              ? "bg-indigo-600 text-white"
              : "border border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
          }`}
        >
          Unread ({unreadCount})
        </button>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading notifications..." />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={filter === "unread" ? "You're all caught up" : "No notifications yet"}
          description="Upcoming task reminders, event alerts, and overdue task notices will appear here."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => {
            const meta = TYPE_META[n.type] || TYPE_META.system;
            const Icon = meta.icon;
            return (
              <Card
                key={n._id}
                className={`flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center ${
                  !n.isRead ? "border-indigo-200 bg-indigo-50/30 dark:border-indigo-900/60 dark:bg-indigo-950/20" : ""
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${meta.iconBg}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                        {n.title}
                      </h3>
                      <Badge color={meta.badge}>{meta.label}</Badge>
                      {!n.isRead && <Badge color="indigo">Unread</Badge>}
                    </div>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                      {n.message}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      {new Date(n.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  {!n.isRead && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleMarkRead(n._id)}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark Read
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                    onClick={() => handleDelete(n._id)}
                    aria-label="Delete notification"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
