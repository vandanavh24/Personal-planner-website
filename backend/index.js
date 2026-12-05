const app = require("./app");
const env = require("./config/env");
const { connectWithRetry } = require("./config/db");
const { startReminderJob } = require("./jobs/reminderJob");

async function startServer() {
  const server = app.listen(env.port, () => {
    console.log(`Server running on port ${env.port}`);
  });

  // Prevent premature keep-alive socket resets behind dev proxies / load balancers
  server.keepAliveTimeout = 65000;
  server.headersTimeout = 66000;

  // Connect to MongoDB and automatically retry if initial connection fails
  await connectWithRetry(env.mongodbUri);

  startReminderJob();
  return server;
}

if (require.main === module) {
  startServer();
}

module.exports = { app, startServer };
