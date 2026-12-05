const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const bcrypt = require("bcryptjs");

process.env.NODE_ENV = "test";
const app = require("../app");
const {
  signAuthToken,
  createResetToken,
  hashResetToken,
} = require("../services/token.service");
const {
  calculateStreaks,
  enrichHabitsWithStats,
  toDateKey,
} = require("../services/analytics.service");
const { registerSchema } = require("../validators/auth.validator");
const { createTaskSchema } = require("../validators/task.validator");
const { createEventSchema } = require("../validators/event.validator");

let server;
let baseUrl;

describe("Backend Unit, Security & HTTP Route Verification", () => {
  before(async () => {
    await new Promise((resolve) => {
      server = app.listen(0, "127.0.0.1", () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it("1. Health and root endpoints respond with expected JSON and text", async () => {
    const rootRes = await fetch(`${baseUrl}/`);
    assert.equal(rootRes.status, 200);
    assert.equal(await rootRes.text(), "Personal Planner Backend Running!");

    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = await healthRes.json();
    assert.equal(healthJson.success, true);
    assert.equal(healthJson.status, "ok");
  });

  it("2. Protected API endpoints reject missing or invalid JWT tokens with 401", async () => {
    const endpoints = [
      "/api/auth/me",
      "/api/users/profile",
      "/api/tasks",
      "/api/events",
      "/api/habits",
      "/api/goals",
      "/api/notifications",
      "/api/dashboard",
    ];

    for (const ep of endpoints) {
      const noToken = await fetch(`${baseUrl}${ep}`);
      assert.equal(noToken.status, 401, `${ep} should require auth`);

      const badToken = await fetch(`${baseUrl}${ep}`, {
        headers: { Authorization: "Bearer invalid.jwt.token" },
      });
      assert.equal(badToken.status, 401, `${ep} should reject invalid token`);
    }
  });

  it("3. Request validation rejects malformed auth, task, and event payloads with 400", async () => {
    const badReg = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "A", email: "not-an-email", password: "short" }),
    });
    assert.equal(badReg.status, 400);

    const parsedTask = createTaskSchema.safeParse({ title: "" });
    assert.equal(parsedTask.success, false);

    const parsedEvent = createEventSchema.safeParse({
      title: "Meeting",
      startDate: "2026-12-10T12:00:00Z",
      endDate: "2026-12-10T10:00:00Z",
    });
    assert.equal(parsedEvent.success, false);

    const parsedUser = registerSchema.safeParse({
      name: "Alex Morgan",
      email: "alex@example.com",
      password: "StrongPassword123!",
    });
    assert.equal(parsedUser.success, true);
  });

  it("4. Unknown routes return 404 JSON error", async () => {
    const res = await fetch(`${baseUrl}/api/non-existent-route`);
    assert.equal(res.status, 404);
    const json = await res.json();
    assert.equal(json.success, false);
  });

  it("5. Token service and bcrypt password hashing work securely", async () => {
    const jwtToken = signAuthToken("507f1f77bcf86cd799439011");
    assert.equal(jwtToken.split(".").length, 3);

    const { rawToken, tokenHash } = createResetToken();
    assert.equal(rawToken.length, 64);
    assert.equal(hashResetToken(rawToken), tokenHash);

    const hashed = await bcrypt.hash("MySecretPass123!", 10);
    assert.notEqual(hashed, "MySecretPass123!");
    assert.equal(await bcrypt.compare("MySecretPass123!", hashed), true);
    assert.equal(await bcrypt.compare("WrongPass", hashed), false);
  });

  it("6. Analytics service computes habit streaks and completion rates accurately", () => {
    const today = new Date("2026-12-04T12:00:00Z");
    const keys = new Set([
      toDateKey(new Date("2026-12-04T12:00:00Z")),
      toDateKey(new Date("2026-12-03T12:00:00Z")),
      toDateKey(new Date("2026-12-02T12:00:00Z")),
      toDateKey(new Date("2026-11-20T12:00:00Z")),
    ]);

    const { currentStreak, bestStreak } = calculateStreaks(keys, today);
    assert.equal(currentStreak, 3);
    assert.equal(bestStreak, 3);

    const habitId = "507f1f77bcf86cd799439012";
    const enriched = enrichHabitsWithStats(
      [{ _id: habitId, name: "Exercise", targetDaysPerWeek: 7 }],
      [
        { habit: habitId, dateKey: toDateKey(today) },
        { habit: habitId, dateKey: toDateKey(new Date("2026-12-03T12:00:00Z")) },
      ],
      today
    );

    assert.equal(enriched[0].completedToday, true);
    assert.equal(enriched[0].currentStreak, 2);
    assert.equal(enriched[0].weeklyCompletions, 2);
  });
});
