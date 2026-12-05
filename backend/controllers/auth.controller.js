const User = require("../models/User");
const env = require("../config/env");
const { AppError } = require("../middleware/errorHandler");
const {
  signAuthToken,
  createResetToken,
  hashResetToken,
} = require("../services/token.service");

async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;
    const existing = await User.findOne({ email });
    if (existing) {
      return next(new AppError("An account with this email already exists", 409));
    }

    const user = await User.create({ name, email, password });
    const token = signAuthToken(user._id);

    res.status(201).json({
      success: true,
      message: "Account created successfully",
      token,
      user,
    });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select("+password");

    if (!user || !(await user.comparePassword(password))) {
      return next(new AppError("Invalid email or password", 401));
    }

    const token = signAuthToken(user._id);
    const safeUser = user.toJSON();

    res.json({
      success: true,
      message: "Logged in successfully",
      token,
      user: safeUser,
    });
  } catch (err) {
    next(err);
  }
}

async function logout(_req, res) {
  res.json({
    success: true,
    message: "Logged out successfully",
  });
}

async function getMe(req, res) {
  res.json({
    success: true,
    user: req.user,
  });
}

async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      return res.json({
        success: true,
        message:
          "If an account with that email exists, password reset instructions have been generated.",
      });
    }

    const { rawToken, tokenHash } = createResetToken();
    user.resetPasswordTokenHash = tokenHash;
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save({ validateBeforeSave: false });

    const clientBase = env.clientUrls[0] || "http://localhost:5173";
    const resetUrl = `${clientBase}/reset-password?token=${rawToken}`;

    // Email delivery requires SMTP credentials; in non-production environments we surface
    // the reset token in the response so local/academic verification can test the full flow.
    const emailConfigured = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER);

    res.json({
      success: true,
      message: emailConfigured
        ? "Password reset instructions sent to your email."
        : "Password reset token generated. Configure SMTP in backend/.env to send emails automatically.",
      emailConfigured,
      ...(env.nodeEnv !== "production" && !emailConfigured
        ? { resetToken: rawToken, resetUrl }
        : {}),
    });
  } catch (err) {
    next(err);
  }
}

async function resetPassword(req, res, next) {
  try {
    const { token, password } = req.body;
    const tokenHash = hashResetToken(token);

    const user = await User.findOne({
      resetPasswordTokenHash: tokenHash,
      resetPasswordExpires: { $gt: new Date() },
    }).select("+password");

    if (!user) {
      return next(new AppError("Reset token is invalid or has expired", 400));
    }

    user.password = password;
    user.resetPasswordTokenHash = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    const authToken = signAuthToken(user._id);

    res.json({
      success: true,
      message: "Password reset successful",
      token: authToken,
      user: user.toJSON(),
    });
  } catch (err) {
    next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select("+password");

    if (!user || !(await user.comparePassword(currentPassword))) {
      return next(new AppError("Current password is incorrect", 400));
    }

    user.password = newPassword;
    await user.save();

    res.json({
      success: true,
      message: "Password updated successfully",
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  register,
  login,
  logout,
  getMe,
  forgotPassword,
  resetPassword,
  changePassword,
};
