const Task = require("../models/Task");
const Event = require("../models/Event");
const Habit = require("../models/Habit");
const HabitCompletion = require("../models/HabitCompletion");
const Goal = require("../models/Goal");
const Notification = require("../models/Notification");

function toDateKey(date = new Date()) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function calculateStreaks(dateKeysSet, today = new Date()) {
  const todayKey = toDateKey(today);
  const yesterdayKey = toDateKey(addDays(today, -1));

  let currentStreak = 0;
  let cursor = dateKeysSet.has(todayKey)
    ? new Date(today)
    : dateKeysSet.has(yesterdayKey)
      ? addDays(today, -1)
      : null;

  if (cursor) {
    while (dateKeysSet.has(toDateKey(cursor))) {
      currentStreak += 1;
      cursor = addDays(cursor, -1);
    }
  }

  const sortedKeys = Array.from(dateKeysSet).sort();
  let bestStreak = 0;
  let run = 0;
  let prevTime = null;

  for (const key of sortedKeys) {
    const [y, m, d] = key.split("-").map(Number);
    const utcDay = Date.UTC(y, m - 1, d);
    if (prevTime !== null && utcDay - prevTime === 86400000) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > bestStreak) bestStreak = run;
    prevTime = utcDay;
  }

  return { currentStreak, bestStreak };
}

function enrichHabitsWithStats(habits, completions, today = new Date()) {
  const todayKey = toDateKey(today);
  const last7Keys = new Set(
    Array.from({ length: 7 }, (_, i) => toDateKey(addDays(today, -i)))
  );
  const last30Keys = new Set(
    Array.from({ length: 30 }, (_, i) => toDateKey(addDays(today, -i)))
  );

  const byHabit = new Map();
  for (const c of completions) {
    const id = c.habit.toString();
    if (!byHabit.has(id)) byHabit.set(id, new Set());
    byHabit.get(id).add(c.dateKey);
  }

  return habits.map((habit) => {
    const id = habit._id.toString();
    const dates = byHabit.get(id) || new Set();
    const { currentStreak, bestStreak } = calculateStreaks(dates, today);

    let weeklyCompletions = 0;
    let monthlyCompletions = 0;
    for (const k of dates) {
      if (last7Keys.has(k)) weeklyCompletions += 1;
      if (last30Keys.has(k)) monthlyCompletions += 1;
    }

    return {
      ...habit,
      completedToday: dates.has(todayKey),
      currentStreak,
      bestStreak,
      weeklyCompletions,
      monthlyCompletions,
      weeklyRate: Math.min(
        100,
        Math.round((weeklyCompletions / (habit.targetDaysPerWeek || 7)) * 100)
      ),
      monthlyRate: Math.round((monthlyCompletions / 30) * 100),
      completedDates: Array.from(dates).sort().reverse().slice(0, 60),
    };
  });
}

async function buildDashboardData(userId) {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  const thirtyDaysAgo = addDays(startOfToday, -29);
  const sevenDaysAhead = addDays(endOfToday, 7);

  const [
    allTasks,
    upcomingEvents,
    habits,
    completions,
    goals,
    unreadNotifications,
  ] = await Promise.all([
    Task.find({ user: userId }).sort({ dueDate: 1, createdAt: -1 }).lean(),
    Event.find({
      user: userId,
      endDate: { $gte: now },
      startDate: { $lte: sevenDaysAhead },
    })
      .sort({ startDate: 1 })
      .limit(8)
      .lean(),
    Habit.find({ user: userId, archived: false }).sort({ createdAt: -1 }).lean(),
    HabitCompletion.find({
      user: userId,
      dateKey: { $gte: toDateKey(addDays(startOfToday, -90)) },
    }).lean(),
    Goal.find({ user: userId }).sort({ targetDate: 1, createdAt: -1 }).lean(),
    Notification.countDocuments({ user: userId, isRead: false }),
  ]);

  const totalTasks = allTasks.length;
  const completedTasks = allTasks.filter((t) => t.status === "Completed").length;
  const inProgressTasks = allTasks.filter((t) => t.status === "In Progress").length;
  const pendingTasks = allTasks.filter((t) => t.status !== "Completed").length;
  const overdueTasksList = allTasks.filter(
    (t) => t.status !== "Completed" && t.dueDate && new Date(t.dueDate) < startOfToday
  );
  const overdueTasks = overdueTasksList.length;

  const todayTasks = allTasks.filter((t) => {
    if (!t.dueDate) return false;
    const d = new Date(t.dueDate);
    return d >= startOfToday && d <= endOfToday;
  });

  const enrichedHabits = enrichHabitsWithStats(habits, completions, now);
  const activeHabitsCount = enrichedHabits.length;
  const habitsCompletedToday = enrichedHabits.filter((h) => h.completedToday).length;
  const habitCompletionRateToday =
    activeHabitsCount > 0
      ? Math.round((habitsCompletedToday / activeHabitsCount) * 100)
      : 0;

  const activeGoals = goals.filter((g) => g.status === "Active");
  const completedGoalsCount = goals.filter((g) => g.status === "Completed").length;

  // Weekly productivity (last 7 days)
  const weeklyProductivity = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const day = addDays(startOfToday, -offset);
    const key = toDateKey(day);
    const label = day.toLocaleDateString("en-US", { weekday: "short" });

    const tasksCompletedOnDay = allTasks.filter(
      (t) => t.completedAt && toDateKey(t.completedAt) === key
    ).length;

    const tasksCreatedOnDay = allTasks.filter(
      (t) => t.createdAt && toDateKey(t.createdAt) === key
    ).length;

    const habitsCompletedOnDay = completions.filter((c) => c.dateKey === key).length;

    weeklyProductivity.push({
      dateKey: key,
      label,
      tasksCompleted: tasksCompletedOnDay,
      tasksCreated: tasksCreatedOnDay,
      habitsCompleted: habitsCompletedOnDay,
    });
  }

  // Monthly productivity (last 30 days grouped into 5-day / weekly buckets or 4 weeks)
  const monthlyProductivity = [];
  for (let weekIdx = 3; weekIdx >= 0; weekIdx -= 1) {
    const bucketEnd = addDays(endOfToday, -weekIdx * 7);
    const bucketStart = addDays(
      new Date(bucketEnd.getFullYear(), bucketEnd.getMonth(), bucketEnd.getDate()),
      -6
    );
    const startKey = toDateKey(bucketStart);
    const endKey = toDateKey(bucketEnd);

    const tasksCompleted = allTasks.filter((t) => {
      if (!t.completedAt) return false;
      const d = new Date(t.completedAt);
      return d >= bucketStart && d <= bucketEnd;
    }).length;

    const habitsCompleted = completions.filter(
      (c) => c.dateKey >= startKey && c.dateKey <= endKey
    ).length;

    const goalsCompleted = goals.filter((g) => {
      if (!g.completedAt) return false;
      const d = new Date(g.completedAt);
      return d >= bucketStart && d <= bucketEnd;
    }).length;

    monthlyProductivity.push({
      label: `${bucketStart.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`,
      tasksCompleted,
      habitsCompleted,
      goalsCompleted,
    });
  }

  const thirtyDayStartKey = toDateKey(thirtyDaysAgo);
  const monthlyHabitCheckins = completions.filter(
    (c) => c.dateKey >= thirtyDayStartKey
  ).length;

  return {
    currentDate: now.toISOString(),
    summary: {
      totalTasks,
      completedTasks,
      inProgressTasks,
      pendingTasks,
      overdueTasks,
      todayTasksCount: todayTasks.length,
      upcomingEventsCount: upcomingEvents.length,
      activeGoalsCount: activeGoals.length,
      completedGoalsCount,
      activeHabitsCount,
      habitsCompletedToday,
      habitCompletionRateToday,
      monthlyHabitCheckins,
      unreadNotifications,
    },
    todayTasks: todayTasks.slice(0, 8),
    overdueTasksList: overdueTasksList.slice(0, 5),
    upcomingEvents,
    activeGoals: activeGoals.slice(0, 6),
    habitsSummary: enrichedHabits.slice(0, 6),
    weeklyProductivity,
    monthlyProductivity,
  };
}

module.exports = {
  toDateKey,
  calculateStreaks,
  enrichHabitsWithStats,
  buildDashboardData,
};
