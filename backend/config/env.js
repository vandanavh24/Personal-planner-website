const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

const isProd = process.env.NODE_ENV === "production";

if (isProd && !process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET environment variable is required in production.");
}

const clientUrls = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((url) => url.trim())
  .filter(Boolean);

module.exports = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || "development",
  isProd,
  mongodbUri: process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/personal-planner",
  jwtSecret: process.env.JWT_SECRET || "dev-fallback-secret-replace-in-env-32chars",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  clientUrls,
};
