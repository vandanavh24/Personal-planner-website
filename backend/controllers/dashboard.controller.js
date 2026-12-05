const { buildDashboardData } = require("../services/analytics.service");
const { syncUserReminders } = require("../services/notification.service");

async function getDashboard(req, res, next) {
  try {
    await syncUserReminders(req.user);
    const dashboard = await buildDashboardData(req.user._id);

    res.json({
      success: true,
      dashboard,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getDashboard };
