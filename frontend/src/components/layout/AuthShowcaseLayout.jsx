import { CalendarDays, CheckCircle2, Flame, Moon, Sparkles, Sun, Target } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";

export default function AuthShowcaseLayout({ title, subtitle, badgeText = "Personal Productivity Hub", children }) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <div className="relative flex min-h-screen bg-slate-50 dark:bg-slate-950">
      <button
        type="button"
        onClick={toggleTheme}
        className="fixed right-4 top-4 z-20 rounded-xl border border-slate-200 bg-white/90 p-2.5 text-slate-600 shadow-xs backdrop-blur-xs transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900/90 dark:text-slate-300 cursor-pointer"
        aria-label="Toggle theme"
      >
        {isDark ? <Sun className="h-4.5 w-4.5 text-amber-400" /> : <Moon className="h-4.5 w-4.5" />}
      </button>

      {/* Left Showcase Panel (Desktop) */}
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-800 p-10 text-white lg:flex xl:p-14">
        <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-45" />
        <div className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-violet-400/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-sky-400/20 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm ring-1 ring-white/25">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <span className="font-display text-xl font-bold tracking-tight">Planora</span>
            <p className="text-xs text-indigo-100">{badgeText}</p>
          </div>
        </div>

        <div className="relative z-10 my-auto max-w-lg space-y-6">
          <div className="space-y-3">
            <h2 className="font-display text-3xl font-bold leading-tight xl:text-4xl">
              Turn scattered days into calm, measurable momentum.
            </h2>
            <p className="text-sm leading-relaxed text-indigo-100/90 xl:text-base">
              Unify your tasks, calendar schedule, daily habits, and long-term goals in one clean workspace.
            </p>
          </div>

          {/* Preview Bento Cards */}
          <div className="grid grid-cols-2 gap-3.5 pt-2">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-indigo-100">Daily Tasks</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-300" />
              </div>
              <p className="mt-2 font-display text-2xl font-bold">8 / 10</p>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/20">
                <div className="h-full w-4/5 rounded-full bg-emerald-400" />
              </div>
            </div>

            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-indigo-100">Habit Streak</span>
                <Flame className="h-4 w-4 text-amber-300" />
              </div>
              <p className="mt-2 font-display text-2xl font-bold">14 Days</p>
              <p className="mt-1 text-[11px] text-indigo-100/80">Consistency builds results</p>
            </div>

            <div className="col-span-2 flex items-center justify-between rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
                  <CalendarDays className="h-4.5 w-4.5 text-sky-200" />
                </div>
                <div>
                  <p className="text-sm font-semibold">Smart Calendar &amp; Reminders</p>
                  <p className="text-xs text-indigo-100/80">Month, Week &amp; Day views with live alerts</p>
                </div>
              </div>
              <Target className="h-5 w-5 text-indigo-200" />
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-indigo-200/80">
          Private by design · Encrypted sessions · Responsive on every screen
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="flex w-full flex-col justify-center px-4 py-12 sm:px-8 lg:w-1/2 lg:px-14">
        <div className="mx-auto w-full max-w-md animate-fade-in">
          <div className="mb-7 text-center lg:text-left">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25 lg:hidden">
              <Sparkles className="h-5 w-5" />
            </div>
            <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
              {title}
            </h1>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
              {subtitle}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
