const cron = require("node-cron");
const mongoose = require("mongoose");
const { syncAllUsersReminders } = require("../services/notification.service");

let scheduledTask = null;

function startReminderJob() {
  if (scheduledTask) return scheduledTask;

  // Run every 5 minutes when MongoDB is connected
  scheduledTask = cron.schedule("*/5 * * * *", async () => {
    if (mongoose.connection.readyState !== 1) return;
    try {
      await syncAllUsersReminders();
    } catch (err) {
      console.error("Reminder job error:", err.message);
    }
  });

  return scheduledTask;
}

function stopReminderJob() {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
  }
}

module.exports = { startReminderJob, stopReminderJob };
