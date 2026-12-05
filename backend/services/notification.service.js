const Notification = require("../models/Notification");
const Task = require("../models/Task");
const Event = require("../models/Event");
const User = require("../models/User");

async function upsertNotification(doc) {
  try {
    await Notification.updateOne(
      { user: doc.user, dedupeKey: doc.dedupeKey },
      { $setOnInsert: doc },
      { upsert: true }
    );
  } catch (err) {
    // Ignore duplicate key race conditions cleanly
    if (err.code !== 11000) throw err;
  }
}

async function syncUserReminders(user) {
  const userDoc =
    typeof user === "string" || !user.notificationPreferences
      ? await User.findById(user._id || user)
      : user;

  if (!userDoc) return 0;

  const prefs = userDoc.notificationPreferences || {};
  const leadMinutes = prefs.reminderLeadMinutes || 60;
  const now = new Date();
  const upcomingCutoff = new Date(now.getTime() + Math.max(leadMinutes, 60) * 60 * 1000);
  const next24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const todayKey = now.toISOString().slice(0, 10);

  let createdCount = 0;

  if (prefs.overdueAlerts !== false) {
    const overdueTasks = await Task.find({
      user: userDoc._id,
      status: { $ne: "Completed" },
      dueDate: { $ne: null, $lt: now },
    }).limit(25);

    for (const task of overdueTasks) {
      const dedupeKey = `overdue_task:${task._id}:${todayKey}`;
      const res = await Notification.updateOne(
        { user: userDoc._id, dedupeKey },
        {
          $setOnInsert: {
            user: userDoc._id,
            type: "overdue_task",
            title: "Overdue Task",
            message: `"${task.title}" was due on ${new Date(task.dueDate).toLocaleString()}.`,
            relatedModel: "Task",
            relatedId: task._id,
            scheduledFor: task.dueDate,
            dedupeKey,
          },
        },
        { upsert: true }
      ).catch((err) => (err.code === 11000 ? null : Promise.reject(err)));
      if (res?.upsertedCount) createdCount += 1;
    }
  }

  if (prefs.taskReminders !== false) {
    const upcomingTasks = await Task.find({
      user: userDoc._id,
      status: { $ne: "Completed" },
      dueDate: { $gte: now, $lte: next24h },
    }).limit(25);

    for (const task of upcomingTasks) {
      const dueStr = new Date(task.dueDate).toISOString().slice(0, 13);
      const dedupeKey = `task_reminder:${task._id}:${dueStr}`;
      const res = await Notification.updateOne(
        { user: userDoc._id, dedupeKey },
        {
          $setOnInsert: {
            user: userDoc._id,
            type: "task_reminder",
            title: "Upcoming Task Due",
            message: `"${task.title}" (${task.priority} priority) is due at ${new Date(task.dueDate).toLocaleString()}.`,
            relatedModel: "Task",
            relatedId: task._id,
            scheduledFor: task.dueDate,
            dedupeKey,
          },
        },
        { upsert: true }
      ).catch((err) => (err.code === 11000 ? null : Promise.reject(err)));
      if (res?.upsertedCount) createdCount += 1;
    }
  }

  if (prefs.eventReminders !== false) {
    const upcomingEvents = await Event.find({
      user: userDoc._id,
      startDate: { $gte: now, $lte: new Date(Math.max(upcomingCutoff.getTime(), next24h.getTime())) },
    }).limit(25);

    for (const ev of upcomingEvents) {
      const startStr = new Date(ev.startDate).toISOString().slice(0, 13);
      const dedupeKey = `event_reminder:${ev._id}:${startStr}`;
      const res = await Notification.updateOne(
        { user: userDoc._id, dedupeKey },
        {
          $setOnInsert: {
            user: userDoc._id,
            type: "event_reminder",
            title: "Upcoming Calendar Event",
            message: `"${ev.title}" starts at ${new Date(ev.startDate).toLocaleString()}.`,
            relatedModel: "Event",
            relatedId: ev._id,
            scheduledFor: ev.startDate,
            dedupeKey,
          },
        },
        { upsert: true }
      ).catch((err) => (err.code === 11000 ? null : Promise.reject(err)));
      if (res?.upsertedCount) createdCount += 1;
    }
  }

  return createdCount;
}

async function syncAllUsersReminders() {
  const users = await User.find({}, "_id notificationPreferences").lean();
  let total = 0;
  for (const u of users) {
    total += await syncUserReminders(u);
  }
  return total;
}

module.exports = {
  upsertNotification,
  syncUserReminders,
  syncAllUsersReminders,
};
