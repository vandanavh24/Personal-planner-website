const path = require("path");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
const mongoose = require("mongoose");

const env = require("./config/env");
const { notFound, errorHandler } = require("./middleware/errorHandler");

const authRoutes = require("./routes/auth.routes");
const userRoutes = require("./routes/user.routes");
const taskRoutes = require("./routes/task.routes");
const eventRoutes = require("./routes/event.routes");
const habitRoutes = require("./routes/habit.routes");
const goalRoutes = require("./routes/goal.routes");
const notificationRoutes = require("./routes/notification.routes");
const dashboardRoutes = require("./routes/dashboard.routes");

const app = express();

app.set("trust proxy", 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.clientUrls.includes(origin) || !env.isProd) {
        return callback(null, true);
      }
      return callback(new Error("CORS origin not allowed"));
    },
    credentials: true,
  })
);

if (env.nodeEnv !== "test") {
  app.use(morgan("dev"));
}

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.nodeEnv === "test" ? 5000 : 400,
  standardHeaders: true,
  legacyHeaders: false,
});

app.use("/api", apiLimiter);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

app.use("/uploads", express.static(path.resolve(__dirname, "uploads")));

app.get("/", (_req, res) => {
  res.send("Personal Planner Backend Running!");
});

app.get("/api/health", (_req, res) => {
  const dbState = mongoose.connection.readyState;
  res.json({
    success: true,
    status: "ok",
    database: dbState === 1 ? "connected" : dbState === 2 ? "connecting" : "disconnected",
    timestamp: new Date().toISOString(),
  });
});

// Ensure API routes fail fast with a clear 503 if MongoDB is not connected yet
app.use("/api", async (req, res, next) => {
  if (env.nodeEnv === "test" || req.path === "/health") {
    return next();
  }
  if (mongoose.connection.readyState === 1) {
    return next();
  }
  if (mongoose.connection.readyState === 2) {
    await new Promise((resolve) => {
      const done = () => resolve();
      const timer = setTimeout(done, 4000);
      mongoose.connection.once("connected", () => {
        clearTimeout(timer);
        done();
      });
    });
  }
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      success: false,
      message: "Database is still connecting or unavailable. Please try again in a moment.",
    });
  }
  next();
});

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/habits", habitRoutes);
app.use("/api/goals", goalRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/dashboard", dashboardRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
