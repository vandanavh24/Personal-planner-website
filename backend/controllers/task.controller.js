const Task = require("../models/Task");
const { AppError } = require("../middleware/errorHandler");

const PRIORITY_WEIGHT = { High: 3, Medium: 2, Low: 1 };

async function listTasks(req, res, next) {
  try {
    const { search, status, priority, category, sortBy = "dueDate", order = "asc" } = req.query;
    const filter = { user: req.user._id };

    if (status && status !== "All") filter.status = status;
    if (priority && priority !== "All") filter.priority = priority;
    if (category && category !== "All") filter.category = category;

    if (search && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escaped, "i");
      filter.$or = [{ title: regex }, { description: regex }, { category: regex }];
    }

    let tasks = await Task.find(filter).lean();

    const dir = order === "desc" ? -1 : 1;
    tasks.sort((a, b) => {
      if (sortBy === "priority") {
        const diff = (PRIORITY_WEIGHT[a.priority] || 0) - (PRIORITY_WEIGHT[b.priority] || 0);
        if (diff !== 0) return diff * dir;
      }
      if (sortBy === "dueDate") {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        const diff = new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
        if (diff !== 0) return diff * dir;
      }
      return (new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()) * (sortBy === "createdAt" ? -dir : 1);
    });

    const categories = await Task.distinct("category", { user: req.user._id });

    res.json({
      success: true,
      count: tasks.length,
      categories: categories.filter(Boolean).sort(),
      tasks,
    });
  } catch (err) {
    next(err);
  }
}

async function getTask(req, res, next) {
  try {
    const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
    if (!task) {
      return next(new AppError("Task not found", 404));
    }
    res.json({ success: true, task });
  } catch (err) {
    next(err);
  }
}

async function createTask(req, res, next) {
  try {
    const task = await Task.create({
      ...req.body,
      user: req.user._id,
    });
    res.status(201).json({
      success: true,
      message: "Task created",
      task,
    });
  } catch (err) {
    next(err);
  }
}

async function updateTask(req, res, next) {
  try {
    const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
    if (!task) {
      return next(new AppError("Task not found", 404));
    }

    Object.assign(task, req.body);
    await task.save();

    res.json({
      success: true,
      message: "Task updated",
      task,
    });
  } catch (err) {
    next(err);
  }
}

async function toggleTask(req, res, next) {
  try {
    const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
    if (!task) {
      return next(new AppError("Task not found", 404));
    }

    task.status = task.status === "Completed" ? "To Do" : "Completed";
    await task.save();

    res.json({
      success: true,
      message: `Task marked as ${task.status}`,
      task,
    });
  } catch (err) {
    next(err);
  }
}

async function deleteTask(req, res, next) {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!task) {
      return next(new AppError("Task not found", 404));
    }
    res.json({
      success: true,
      message: "Task deleted",
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listTasks,
  getTask,
  createTask,
  updateTask,
  toggleTask,
  deleteTask,
};
