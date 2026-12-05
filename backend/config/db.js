const mongoose = require("mongoose");
const env = require("./env");

let retryTimer = null;

async function connectDB(uri = env.mongodbUri) {
  if (!uri) {
    throw new Error("MONGODB_URI is not configured.");
  }

  mongoose.set("strictQuery", true);

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 15000,
      family: 4,
    });
    console.log(`MongoDB Connected Successfully (${mongoose.connection.name})`);
    return mongoose.connection;
  } catch (err) {
    console.error("MongoDB connection failed:", err.message);
    if (uri.includes("mongodb+srv")) {
      console.error(
        "Tip: Verify your Atlas credentials and ensure your IP address is whitelisted in MongoDB Atlas Network Access, or set MONGODB_URI=mongodb://127.0.0.1:27017/personal-planner for local development."
      );
    }
    throw err;
  }
}

function connectWithRetry(uri = env.mongodbUri, intervalMs = 5000) {
  const attempt = async () => {
    if (mongoose.connection.readyState === 1 || mongoose.connection.readyState === 2) {
      return;
    }
    try {
      await connectDB(uri);
      if (retryTimer) {
        clearInterval(retryTimer);
        retryTimer = null;
      }
    } catch {
      if (!retryTimer) {
        console.log(`Retrying MongoDB connection every ${intervalMs / 1000}s...`);
        retryTimer = setInterval(attempt, intervalMs);
      }
    }
  };

  return attempt();
}

module.exports = { connectDB, connectWithRetry };
