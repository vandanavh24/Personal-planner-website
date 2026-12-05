const Goal = require("../models/Goal");
const { AppError } = require("../middleware/errorHandler");

async function listGoals(req, res, next) {
  try {
    const { status, category } = req.query;
    const filter = { user: req.user._id };

    if (status && status !== "All") filter.status = status;
    if (category && category !== "All") filter.category = category;

    const goals = await Goal.find(filter)
      .sort({ status: 1, targetDate: 1, createdAt: -1 })
      .lean();

    res.json({
      success: true,
      count: goals.length,
      goals,
    });
  } catch (err) {
    next(err);
  }
}

async function createGoal(req, res, next) {
  try {
    const goal = await Goal.create({
      ...req.body,
      user: req.user._id,
    });
    res.status(201).json({
      success: true,
      message: "Goal created",
      goal,
    });
  } catch (err) {
    next(err);
  }
}

async function updateGoal(req, res, next) {
  try {
    const goal = await Goal.findOne({ _id: req.params.id, user: req.user._id });
    if (!goal) {
      return next(new AppError("Goal not found", 404));
    }

    Object.assign(goal, req.body);
    if (req.body.status === "Active" && goal.progress >= 100 && req.body.progress === undefined) {
      goal.progress = 95;
    }
    await goal.save();

    res.json({
      success: true,
      message: "Goal updated",
      goal,
    });
  } catch (err) {
    next(err);
  }
}

async function updateGoalProgress(req, res, next) {
  try {
    const goal = await Goal.findOne({ _id: req.params.id, user: req.user._id });
    if (!goal) {
      return next(new AppError("Goal not found", 404));
    }

    goal.progress = req.body.progress;
    if (goal.progress < 100 && goal.status === "Completed") {
      goal.status = "Active";
    }
    await goal.save();

    res.json({
      success: true,
      message: "Goal progress updated",
      goal,
    });
  } catch (err) {
    next(err);
  }
}

async function deleteGoal(req, res, next) {
  try {
    const goal = await Goal.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!goal) {
      return next(new AppError("Goal not found", 404));
    }
    res.json({
      success: true,
      message: "Goal deleted",
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listGoals,
  createGoal,
  updateGoal,
  updateGoalProgress,
  deleteGoal,
};
