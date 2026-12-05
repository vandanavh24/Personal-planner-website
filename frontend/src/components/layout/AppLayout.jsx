import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  CalendarDays,
  CheckCheck,
  CheckSquare,
  ChevronDown,
  Clock,
  Flame,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Plus,
  Settings,
  Sparkles,
  Sun,
  Target,
  X,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { notificationsApi } from "../../api/services";
import { resolveAssetUrl } from "../../api/client";

const NAV_GROUPS = [
  {
    label: "Workspace",
    items: [
      { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { to: "/tasks", label: "Tasks", icon: CheckSquare },
      { to: "/calendar", label: "Calendar", icon: CalendarDays },
    ],
  },
  {
    label: "Growth",
    items: [
      { to: "/habits", label: "Habits", icon: Flame },
      { to: "/goals", label: "Goals", icon: Target },
    ],
  },
  {
    label: "Preferences",
    items: [
      { to: "/notifications", label: "Notifications", icon: Bell },
      { to: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

const NOTIF_ICON = {
  overdue_task: { icon: AlertTriangle, cls: "text-rose-500 bg-rose-50 dark:bg-rose-500/15" },
  task_reminder: { icon: Clock, cls: "text-amber-500 bg-amber-50 dark:bg-amber-500/15" },
  event_reminder: { icon: CalendarClock, cls: "text-indigo-500 bg-indigo-50 dark:bg-indigo-500/15" },
};

function SidebarContent({
  user,
  avatarSrc,
  initials,
  unreadCount,
  onCloseMobile,
  onLogout,
}) {
  return (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="mb-6 flex items-center justify-between px-2 pt-1">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                Planora
              </span>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Personal Productivity
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {group.label}
              </p>
              <nav className="space-y-1">
                {group.items.map(({ to, label, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    className={({ isActive }) =>
                      `group relative flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                        isActive
                          ? "bg-indigo-50 text-indigo-700 shadow-2xs dark:bg-indigo-500/15 dark:text-indigo-300"
                          : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100"
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-indigo-600 dark:bg-indigo-400" />
                        )}
                        <span className="flex items-center gap-3">
                          <Icon
                            className={`h-4.5 w-4.5 transition-transform group-hover:scale-105 ${
                              isActive ? "text-indigo-600 dark:text-indigo-400" : ""
                            }`}
                          />
                          {label}
                        </span>
                        {to === "/notifications" && unreadCount > 0 && (
                          <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-semibold text-white shadow-xs">
                            {unreadCount > 99 ? "99+" : unreadCount}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                ))}
              </nav>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-3 border-t border-slate-200/80 pt-4 dark:border-slate-800">
        <NavLink
          to="/settings"
          className="flex items-center gap-3 rounded-xl bg-slate-50 p-2.5 transition hover:bg-slate-100 dark:bg-slate-800/60 dark:hover:bg-slate-800"
        >
          {avatarSrc ? (
            <img
              src={avatarSrc}
              alt={user?.name}
              className="h-9 w-9 rounded-full object-cover ring-2 ring-indigo-500/25"
            />
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-600 to-violet-600 text-xs font-semibold text-white">
              {initials}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
              {user?.name}
            </p>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
              {user?.email}
            </p>
          </div>
        </NavLink>

        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-sm font-medium text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10 cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </div>
    </div>
  );
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [recentUnread, setRecentUnread] = useState([]);
  const [notifPopoverOpen, setNotifPopoverOpen] = useState(false);
  const [quickCreateOpen, setQuickCreateOpen] = useState(false);

  const notifRef = useRef(null);
  const quickRef = useRef(null);

  const [todayFormatted] = useState(() =>
    new Date().toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    })
  );

  useEffect(() => {
    setMobileOpen(false);
    setNotifPopoverOpen(false);
    setQuickCreateOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifPopoverOpen(false);
      }
      if (quickRef.current && !quickRef.current.contains(e.target)) {
        setQuickCreateOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const loadUnread = async () => {
    try {
      const res = await notificationsApi.list({ unreadOnly: true });
      setUnreadCount(res.unreadCount || 0);
      setRecentUnread((res.notifications || []).slice(0, 5));
    } catch {
      // Ignore transient badge error
    }
  };

  useEffect(() => {
    loadUnread();
    const timer = setInterval(loadUnread, 60000);
    return () => clearInterval(timer);
  }, [location.pathname]);

  const handleMarkAllRead = async () => {
    try {
      await notificationsApi.markAllRead();
      setUnreadCount(0);
      setRecentUnread([]);
    } catch {
      // Ignore
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const currentNav = ALL_NAV_ITEMS.find((item) => location.pathname.startsWith(item.to));

  const initials = (user?.name || "U")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const avatarSrc = resolveAssetUrl(user?.avatarUrl);

  const sidebarProps = {
    user,
    avatarSrc,
    initials,
    unreadCount,
    onCloseMobile: () => setMobileOpen(false),
    onLogout: handleLogout,
  };

  return (
    <div className="bg-aurora-canvas flex min-h-screen">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200/80 bg-white/85 backdrop-blur-xl lg:block dark:border-slate-800/80 dark:bg-slate-900/85">
        <div className="sticky top-0 h-screen overflow-y-auto">
          <SidebarContent {...sidebarProps} />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 bg-white shadow-2xl dark:bg-slate-900">
            <SidebarContent {...sidebarProps} />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/80 px-4 backdrop-blur-xl sm:px-6 dark:border-slate-800/80 dark:bg-slate-900/80">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2.5">
              {currentNav && (
                <div className="hidden h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 sm:flex dark:bg-indigo-500/15 dark:text-indigo-400">
                  <currentNav.icon className="h-4 w-4" />
                </div>
              )}
              <h1 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {currentNav?.label || "Workspace"}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <span className="hidden rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 md:inline-flex dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {todayFormatted}
            </span>

            {/* Quick Create Menu */}
            <div className="relative" ref={quickRef}>
              <button
                type="button"
                onClick={() => setQuickCreateOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Quick Add</span>
                <ChevronDown className="h-3.5 w-3.5 opacity-80" />
              </button>

              {quickCreateOpen && (
                <div className="animate-modal-in absolute right-0 mt-2 w-48 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-800 dark:bg-slate-900">
                  {[
                    { label: "New Task", to: "/tasks?new=1", icon: CheckSquare },
                    { label: "New Event", to: "/calendar?new=1", icon: CalendarDays },
                    { label: "New Habit", to: "/habits?new=1", icon: Flame },
                    { label: "New Goal", to: "/goals?new=1", icon: Target },
                  ].map(({ label, to, icon: Icon }) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => {
                        setQuickCreateOpen(false);
                        navigate(to);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700 dark:text-slate-200 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-300 cursor-pointer"
                    >
                      <Icon className="h-4 w-4 text-indigo-500" />
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer"
              aria-label="Toggle color theme"
              title={isDark ? "Switch to light mode" : "Switch to dark mode"}
            >
              {isDark ? <Sun className="h-4.5 w-4.5 text-amber-400" /> : <Moon className="h-4.5 w-4.5" />}
            </button>

            {/* Notifications Popover */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifPopoverOpen((v) => !v)}
                className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="h-4.5 w-4.5" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-white dark:ring-slate-900">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              {notifPopoverOpen && (
                <div className="animate-modal-in absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-800 dark:bg-slate-900">
                  <div className="mb-2 flex items-center justify-between px-1">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                      Reminders ({unreadCount})
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400 cursor-pointer"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        Mark all read
                      </button>
                    )}
                  </div>

                  {recentUnread.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                      No unread reminders right now.
                    </p>
                  ) : (
                    <div className="max-h-64 space-y-1.5 overflow-y-auto">
                      {recentUnread.map((n) => {
                        const meta = NOTIF_ICON[n.type] || NOTIF_ICON.task_reminder;
                        const Icon = meta.icon;
                        return (
                          <div
                            key={n._id}
                            className="flex items-start gap-2.5 rounded-xl p-2 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                          >
                            <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${meta.cls}`}>
                              <Icon className="h-3.5 w-3.5" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                                {n.title}
                              </p>
                              <p className="line-clamp-2 text-[11px] text-slate-500 dark:text-slate-400">
                                {n.message}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setNotifPopoverOpen(false);
                      navigate("/notifications");
                    }}
                    className="mt-2 w-full rounded-xl border border-slate-200 py-2 text-center text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Open Notification Center →
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
