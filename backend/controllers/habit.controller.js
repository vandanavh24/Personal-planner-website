const Habit = require("../models/Habit");
const HabitCompletion = require("../models/HabitCompletion");
const { AppError } = require("../middleware/errorHandler");
const { toDateKey, enrichHabitsWithStats } = require("../services/analytics.service");

async function listHabits(req, res, next) {
  try {
    const includeArchived = req.query.includeArchived === "true";
    const filter = { user: req.user._id };
    if (!includeArchived) filter.archived = false;

    const [habits, completions] = await Promise.all([
      Habit.find(filter).sort({ createdAt: -1 }).lean(),
      HabitCompletion.find({ user: req.user._id }).lean(),
    ]);

    const enriched = enrichHabitsWithStats(habits, completions);

    // Weekly and monthly aggregate series for habit analytics
    const today = new Date();
    const weeklySeries = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const key = toDateKey(d);
      const count = completions.filter((c) => c.dateKey === key).length;
      weeklySeries.push({
        dateKey: key,
        label: d.toLocaleDateString("en-US", { weekday: "short" }),
        completions: count,
      });
    }

    const monthlySeries = [];
    for (let i = 29; i >= 0; i -= 1) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const key = toDateKey(d);
      const count = completions.filter((c) => c.dateKey === key).length;
      monthlySeries.push({
        dateKey: key,
        label: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        completions: count,
      });
    }

    res.json({
      success: true,
      count: enriched.length,
      habits: enriched,
      stats: {
        weeklySeries,
        monthlySeries,
        totalCompletions: completions.length,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function createHabit(req, res, next) {
  try {
    const habit = await Habit.create({
      ...req.body,
      user: req.user._id,
    });
    const [enriched] = enrichHabitsWithStats([habit.toObject()], []);
    res.status(201).json({
      success: true,
      message: "Habit created",
      habit: enriched,
    });
  } catch (err) {
    next(err);
  }
}

async function updateHabit(req, res, next) {
  try {
    const habit = await Habit.findOne({ _id: req.params.id, user: req.user._id });
    if (!habit) {
      return next(new AppError("Habit not found", 404));
    }

    Object.assign(habit, req.body);
    await habit.save();

    const completions = await HabitCompletion.find({
      user: req.user._id,
      habit: habit._id,
    }).lean();
    const [enriched] = enrichHabitsWithStats([habit.toObject()], completions);

    res.json({
      success: true,
      message: "Habit updated",
      habit: enriched,
    });
  } catch (err) {
    next(err);
  }
}

async function deleteHabit(req, res, next) {
  try {
    const habit = await Habit.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!habit) {
      return next(new AppError("Habit not found", 404));
    }

    await HabitCompletion.deleteMany({ user: req.user._id, habit: habit._id });

    res.json({
      success: true,
      message: "Habit and its completion history deleted",
    });
  } catch (err) {
    next(err);
  }
}

async function toggleHabitCompletion(req, res, next) {
  try {
    const habit = await Habit.findOne({ _id: req.params.id, user: req.user._id });
    if (!habit) {
      return next(new AppError("Habit not found", 404));
    }

    const dateKey = req.body.dateKey || toDateKey(new Date());
    const existing = await HabitCompletion.findOne({
      user: req.user._id,
      habit: habit._id,
      dateKey,
    });

    let completed = false;
    if (existing) {
      await HabitCompletion.deleteOne({ _id: existing._id });
      completed = false;
    } else {
      try {
        await HabitCompletion.create({
          user: req.user._id,
          habit: habit._id,
          dateKey,
          notes: req.body.notes || "",
        });
        completed = true;
      } catch (err) {
        if (err.code === 11000) {
          return next(new AppError("Completion already recorded for this date", 409));
        }
        throw err;
      }
    }

    const completions = await HabitCompletion.find({
      user: req.user._id,
      habit: habit._id,
    }).lean();
    const [enriched] = enrichHabitsWithStats([habit.toObject()], completions);

    res.json({
      success: true,
      message: completed
        ? `Habit marked completed for ${dateKey}`
        : `Habit completion removed for ${dateKey}`,
      completed,
      dateKey,
      habit: enriched,
    });
  } catch (err) {
    next(err);
  }
}

async function getHabitHistory(req, res, next) {
  try {
    const limit = Math.min(Number(req.query.limit) || 50, 200);
    const history = await HabitCompletion.find({ user: req.user._id })
      .populate("habit", "name color category")
      .sort({ dateKey: -1, completedAt: -1 })
      .limit(limit)
      .lean();

    res.json({
      success: true,
      count: history.length,
      history,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listHabits,
  createHabit,
  updateHabit,
  deleteHabit,
  toggleHabitCompletion,
  getHabitHistory,
};
