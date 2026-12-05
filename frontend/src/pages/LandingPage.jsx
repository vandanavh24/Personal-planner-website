import { Link, Navigate } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  BellRing,
  CalendarDays,
  CheckCircle2,
  CheckSquare,
  Flame,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

const FEATURES = [
  {
    title: "Smart Task Boards",
    desc: "Switch effortlessly between List and Kanban Board views with priorities, categories, and due reminders.",
    icon: CheckSquare,
    grad: "from-indigo-500 to-violet-600",
  },
  {
    title: "Unified Calendar",
    desc: "View events and scheduled tasks side-by-side across Month, Week, and Day timelines.",
    icon: CalendarDays,
    grad: "from-sky-500 to-indigo-600",
  },
  {
    title: "Habit Streak Engine",
    desc: "Build daily momentum with a 7-day check-in matrix, 28-day heatmap, and streak analytics.",
    icon: Flame,
    grad: "from-amber-500 to-rose-500",
  },
  {
    title: "Goal Milestones",
    desc: "Break long-term ambitions into milestones with circular progress rings and target dates.",
    icon: Target,
    grad: "from-emerald-500 to-teal-600",
  },
  {
    title: "Live Productivity Charts",
    desc: "Monitor weekly and monthly output dynamically powered by your real workspace activity.",
    icon: BarChart3,
    grad: "from-violet-500 to-fuchsia-600",
  },
  {
    title: "Automated Reminders",
    desc: "Stay ahead of upcoming tasks, events, and overdue work with customizable in-app alerts.",
    icon: BellRing,
    grad: "from-rose-500 to-pink-600",
  },
];

export default function LandingPage() {
  const { isAuthenticated, loading } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  if (!loading && isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="bg-aurora-canvas min-h-screen text-slate-900 dark:text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/75 backdrop-blur-xl dark:border-slate-800/70 dark:bg-slate-950/75">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 via-violet-600 to-pink-500 text-white shadow-md shadow-indigo-500/25">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="font-display text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Planora
            </span>
          </Link>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-xl border border-slate-200 bg-white/90 p-2 text-slate-600 transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 cursor-pointer"
              aria-label="Toggle theme"
            >
              {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link
              to="/login"
              className="rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Sign in
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition hover:from-indigo-500 hover:to-violet-500"
            >
              Get Started
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-14 pb-20 sm:pt-20 sm:pb-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center animate-fade-in">
            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 bg-indigo-50/80 px-4 py-1.5 text-xs font-semibold text-indigo-700 shadow-2xs dark:border-indigo-800/70 dark:bg-indigo-950/60 dark:text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" />
              All-in-One Personal Productivity Workspace
            </span>

            <h1 className="mt-6 font-display text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl dark:text-white">
              Plan your day with{" "}
              <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-pink-500 bg-clip-text text-transparent">
                clarity &amp; momentum
              </span>
            </h1>

            <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
              Combine tasks, calendar events, daily habits, and long-term goals inside one
              fast, private workspace built for focus.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3.5 text-base font-semibold text-white shadow-lg shadow-indigo-500/30 transition hover:-translate-y-0.5 hover:from-indigo-500 hover:to-violet-500"
              >
                Start Planning Free
                <ArrowRight className="h-4.5 w-4.5" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white/90 px-6 py-3.5 text-base font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Sign in to Workspace
              </Link>
            </div>
          </div>

          {/* Showcase Preview Mockup */}
          <div className="mx-auto mt-14 max-w-5xl animate-fade-in">
            <div className="relative rounded-3xl border border-slate-200/80 bg-white/80 p-3 shadow-2xl shadow-indigo-500/10 backdrop-blur-xl sm:p-5 dark:border-slate-800 dark:bg-slate-900/85">
              <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-rose-400" />
                  <span className="h-3 w-3 rounded-full bg-amber-400" />
                  <span className="h-3 w-3 rounded-full bg-emerald-400" />
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  planora.app/dashboard
                </span>
                <span className="flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Synced
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {/* Mock Hero Card */}
                <div className="rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-5 text-white md:col-span-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-indigo-100">
                    Today&apos;s Focus
                  </p>
                  <h3 className="mt-1 font-display text-xl font-bold">
                    Stay on top of what matters most
                  </h3>
                  <div className="mt-4 grid grid-cols-3 gap-2.5">
                    {[
                      { k: "Tasks Done", v: "12 / 15" },
                      { k: "Active Streak", v: "14 Days" },
                      { k: "Goal Progress", v: "84%" },
                    ].map((item) => (
                      <div
                        key={item.k}
                        className="rounded-xl bg-white/15 p-3 backdrop-blur-xs"
                      >
                        <p className="text-[11px] text-indigo-100">{item.k}</p>
                        <p className="mt-1 font-display text-lg font-bold">{item.v}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Mock Checklist Card */}
                <div className="animate-float-slow rounded-2xl border border-slate-200/80 bg-slate-50/90 p-4 dark:border-slate-800 dark:bg-slate-800/70">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Priority Queue
                  </p>
                  <div className="mt-3 space-y-2.5">
                    {[
                      { title: "Design System Review", done: true },
                      { title: "Team Architecture Sync", done: true },
                      { title: "Evening Workout · 30m", done: false },
                    ].map((t) => (
                      <div
                        key={t.title}
                        className="flex items-center gap-2.5 rounded-xl bg-white px-3 py-2 text-xs font-medium shadow-2xs dark:bg-slate-900"
                      >
                        <CheckCircle2
                          className={`h-4 w-4 shrink-0 ${
                            t.done ? "text-emerald-500" : "text-slate-300 dark:text-slate-600"
                          }`}
                        />
                        <span className={t.done ? "line-through text-slate-400" : ""}>
                          {t.title}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="border-t border-slate-200/70 bg-white/60 py-20 backdrop-blur-xs dark:border-slate-800/70 dark:bg-slate-950/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
              Everything you need to stay organized
            </h2>
            <p className="mt-2.5 text-sm text-slate-600 sm:text-base dark:text-slate-400">
              Thoughtfully designed workflows that connect your daily schedule to your long-term goals.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ title, desc, icon: Icon, grad }) => (
              <div
                key={title}
                className="group rounded-2xl border border-slate-200/80 bg-white/95 p-6 shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-indigo-300 hover:shadow-xl hover:shadow-indigo-500/10 dark:border-slate-800 dark:bg-slate-900/90 dark:hover:border-indigo-700"
              >
                <div
                  className={`inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${grad} text-white shadow-md transition-transform group-hover:scale-105`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-display text-lg font-bold text-slate-900 dark:text-white">
                  {title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200/70 py-8 text-center text-xs text-slate-500 dark:border-slate-800/70 dark:text-slate-400">
        Planora Personal Planner · Built with React, Tailwind CSS, Express &amp; MongoDB
      </footer>
    </div>
  );
}
