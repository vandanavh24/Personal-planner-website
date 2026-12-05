const Notification = require("../models/Notification");
const { AppError } = require("../middleware/errorHandler");
const { syncUserReminders } = require("../services/notification.service");

async function listNotifications(req, res, next) {
  try {
    await syncUserReminders(req.user);

    const filter = { user: req.user._id };
    if (req.query.unreadOnly === "true") {
      filter.isRead = false;
    }

    const [notifications, unreadCount] = await Promise.all([
      Notification.find(filter).sort({ createdAt: -1 }).limit(100).lean(),
      Notification.countDocuments({ user: req.user._id, isRead: false }),
    ]);

    res.json({
      success: true,
      unreadCount,
      notifications,
    });
  } catch (err) {
    next(err);
  }
}

async function syncNotifications(req, res, next) {
  try {
    const createdCount = await syncUserReminders(req.user);
    const unreadCount = await Notification.countDocuments({
      user: req.user._id,
      isRead: false,
    });
    res.json({
      success: true,
      createdCount,
      unreadCount,
    });
  } catch (err) {
    next(err);
  }
}

async function markAsRead(req, res, next) {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { isRead: true },
      { new: true }
    );

    if (!notification) {
      return next(new AppError("Notification not found", 404));
    }

    const unreadCount = await Notification.countDocuments({
      user: req.user._id,
      isRead: false,
    });

    res.json({
      success: true,
      notification,
      unreadCount,
    });
  } catch (err) {
    next(err);
  }
}

async function markAllAsRead(req, res, next) {
  try {
    await Notification.updateMany(
      { user: req.user._id, isRead: false },
      { $set: { isRead: true } }
    );

    res.json({
      success: true,
      message: "All notifications marked as read",
      unreadCount: 0,
    });
  } catch (err) {
    next(err);
  }
}

async function deleteNotification(req, res, next) {
  try {
    const deleted = await Notification.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });
    if (!deleted) {
      return next(new AppError("Notification not found", 404));
    }
    res.json({
      success: true,
      message: "Notification deleted",
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listNotifications,
  syncNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
};
