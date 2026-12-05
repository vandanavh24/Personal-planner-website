const fs = require("fs");
const path = require("path");
const User = require("../models/User");
const Task = require("../models/Task");
const Event = require("../models/Event");
const Habit = require("../models/Habit");
const HabitCompletion = require("../models/HabitCompletion");
const Goal = require("../models/Goal");
const Notification = require("../models/Notification");
const { AppError } = require("../middleware/errorHandler");
const { avatarDir } = require("../middleware/upload");

function removeLocalAvatar(avatarUrl) {
  if (!avatarUrl || !avatarUrl.startsWith("/uploads/avatars/")) return;
  const filename = path.basename(avatarUrl);
  const fullPath = path.join(avatarDir, filename);
  if (fs.existsSync(fullPath)) {
    fs.unlink(fullPath, () => {});
  }
}

async function getProfile(req, res) {
  res.json({
    success: true,
    user: req.user,
  });
}

async function updateProfile(req, res, next) {
  try {
    const { name, email, themePreference, notificationPreferences } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) {
      return next(new AppError("User not found", 404));
    }

    if (email && email !== user.email) {
      const exists = await User.findOne({ email, _id: { $ne: user._id } });
      if (exists) {
        return next(new AppError("Email is already in use by another account", 409));
      }
      user.email = email;
    }

    if (name !== undefined) user.name = name;
    if (themePreference !== undefined) user.themePreference = themePreference;
    if (notificationPreferences !== undefined) {
      user.notificationPreferences = {
        ...user.notificationPreferences.toObject(),
        ...notificationPreferences,
      };
    }

    await user.save();

    res.json({
      success: true,
      message: "Profile updated successfully",
      user,
    });
  } catch (err) {
    next(err);
  }
}

async function uploadAvatar(req, res, next) {
  try {
    if (!req.file) {
      return next(new AppError("Please select an image file to upload", 400));
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return next(new AppError("User not found", 404));
    }

    const previousAvatar = user.avatarUrl;
    user.avatarUrl = `/uploads/avatars/${req.file.filename}`;
    await user.save();

    if (previousAvatar && previousAvatar !== user.avatarUrl) {
      removeLocalAvatar(previousAvatar);
    }

    res.json({
      success: true,
      message: "Profile picture updated",
      avatarUrl: user.avatarUrl,
      user,
    });
  } catch (err) {
    next(err);
  }
}

async function deleteAccount(req, res, next) {
  try {
    const { password } = req.body;
    const user = await User.findById(req.user._id).select("+password");

    if (!user || !(await user.comparePassword(password))) {
      return next(new AppError("Incorrect password", 400));
    }

    const userId = user._id;
    removeLocalAvatar(user.avatarUrl);

    await Promise.all([
      Task.deleteMany({ user: userId }),
      Event.deleteMany({ user: userId }),
      Habit.deleteMany({ user: userId }),
      HabitCompletion.deleteMany({ user: userId }),
      Goal.deleteMany({ user: userId }),
      Notification.deleteMany({ user: userId }),
      User.deleteOne({ _id: userId }),
    ]);

    res.json({
      success: true,
      message: "Account and all personal data deleted permanently",
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getProfile,
  updateProfile,
  uploadAvatar,
  deleteAccount,
};
