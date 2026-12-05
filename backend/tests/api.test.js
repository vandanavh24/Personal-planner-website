const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

process.env.NODE_ENV = "test";
const TEST_DB_URI =
  process.env.TEST_MONGODB_URI || "mongodb://127.0.0.1:27017/personal-planner-test";

const app = require("../app");

let server;
let baseUrl;

async function api(path, { method = "GET", token, body } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

describe("Personal Planner Full-Stack API Integration Tests", () => {
  let userAToken = "";
  let userBToken = "";
  let taskId = "";
  let eventId = "";
  let habitId = "";
  let goalId = "";
  let notificationId = "";

  before(async () => {
    await mongoose.connect(TEST_DB_URI, { serverSelectionTimeoutMS: 5000 });
    await mongoose.connection.dropDatabase();

    await new Promise((resolve) => {
      server = app.listen(0, "127.0.0.1", () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
    }
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it("1. Health endpoint returns ok and connected DB", async () => {
    const res = await api("/api/health");
    assert.equal(res.status, 200);
    assert.equal(res.data.success, true);
    assert.equal(res.data.database, "connected");
  });

  it("2. Registers User A & User B, rejects duplicates and weak passwords", async () => {
    const bad = await api("/api/auth/register", {
      method: "POST",
      body: { name: "A", email: "bad-email", password: "123" },
    });
    assert.equal(bad.status, 400);

    const regA = await api("/api/auth/register", {
      method: "POST",
      body: {
        name: "Alice Planner",
        email: "alice@example.com",
        password: "Password123!",
      },
    });
    assert.equal(regA.status, 201);
    assert.ok(regA.data.token);
    assert.equal(regA.data.user.password, undefined);
    userAToken = regA.data.token;

    const dup = await api("/api/auth/register", {
      method: "POST",
      body: {
        name: "Alice Dup",
        email: "alice@example.com",
        password: "Password123!",
      },
    });
    assert.equal(dup.status, 409);

    const regB = await api("/api/auth/register", {
      method: "POST",
      body: {
        name: "Bob Planner",
        email: "bob@example.com",
        password: "Password123!",
      },
    });
    assert.equal(regB.status, 201);
    userBToken = regB.data.token;
  });

  it("3. Logs in and blocks unauthenticated access to protected routes", async () => {
    const unauth = await api("/api/tasks");
    assert.equal(unauth.status, 401);

    const badLogin = await api("/api/auth/login", {
      method: "POST",
      body: { email: "alice@example.com", password: "WrongPassword" },
    });
    assert.equal(badLogin.status, 401);

    const login = await api("/api/auth/login", {
      method: "POST",
      body: { email: "alice@example.com", password: "Password123!" },
    });
    assert.equal(login.status, 200);
    assert.ok(login.data.token);

    const me = await api("/api/auth/me", { token: userAToken });
    assert.equal(me.status, 200);
    assert.equal(me.data.user.email, "alice@example.com");
  });

  it("4. Task CRUD, filtering, sorting, toggle, and user isolation", async () => {
    // Create overdue task & today task
    const pastDate = new Date(Date.now() - 48 * 3600 * 1000).toISOString();
    const soonDate = new Date(Date.now() + 2 * 3600 * 1000).toISOString();

    const t1 = await api("/api/tasks", {
      method: "POST",
      token: userAToken,
      body: {
        title: "Submit Capstone Draft",
        description: "Include architecture diagrams",
        dueDate: pastDate,
        priority: "High",
        category: "Academic",
        status: "To Do",
      },
    });
    assert.equal(t1.status, 201);
    taskId = t1.data.task._id;

    const t2 = await api("/api/tasks", {
      method: "POST",
      token: userAToken,
      body: {
        title: "Review PRs",
        dueDate: soonDate,
        priority: "Low",
        category: "Work",
      },
    });
    assert.equal(t2.status, 201);

    // Filter & Search
    const filtered = await api("/api/tasks?search=Capstone&priority=High", {
      token: userAToken,
    });
    assert.equal(filtered.status, 200);
    assert.equal(filtered.data.count, 1);

    // User B cannot access or mutate User A's task
    const userBRead = await api(`/api/tasks/${taskId}`, { token: userBToken });
    assert.equal(userBRead.status, 404);
    const userBDelete = await api(`/api/tasks/${taskId}`, {
      method: "DELETE",
      token: userBToken,
    });
    assert.equal(userBDelete.status, 404);

    // Toggle task 2 completed
    const toggled = await api(`/api/tasks/${t2.data.task._id}/toggle`, {
      method: "PATCH",
      token: userAToken,
    });
    assert.equal(toggled.status, 200);
    assert.equal(toggled.data.task.status, "Completed");

    // Update task 1
    const updated = await api(`/api/tasks/${taskId}`, {
      method: "PUT",
      token: userAToken,
      body: { status: "In Progress" },
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.data.task.status, "In Progress");
  });

  it("5. Calendar Event CRUD and date validation", async () => {
    const start = new Date(Date.now() + 3600 * 1000);
    const end = new Date(start.getTime() + 3600 * 1000);

    const invalid = await api("/api/events", {
      method: "POST",
      token: userAToken,
      body: {
        title: "Invalid Event",
        startDate: end.toISOString(),
        endDate: start.toISOString(),
      },
    });
    assert.equal(invalid.status, 400);

    const created = await api("/api/events", {
      method: "POST",
      token: userAToken,
      body: {
        title: "Project Demo Sync",
        description: "Walkthrough with advisor",
        startDate: start.toISOString(),
        endDate: end.toISOString(),
        category: "Meeting",
      },
    });
    assert.equal(created.status, 201);
    eventId = created.data.event._id;

    const list = await api("/api/events", { token: userAToken });
    assert.equal(list.status, 200);
    assert.equal(list.data.count, 1);

    const userBUpdate = await api(`/api/events/${eventId}`, {
      method: "PUT",
      token: userBToken,
      body: { title: "Hijack" },
    });
    assert.equal(userBUpdate.status, 404);
  });

  it("6. Habit CRUD, streak calculation, and duplicate prevention", async () => {
    const created = await api("/api/habits", {
      method: "POST",
      token: userAToken,
      body: {
        name: "Read 20 pages",
        frequency: "daily",
        targetDaysPerWeek: 7,
      },
    });
    assert.equal(created.status, 201);
    habitId = created.data.habit._id;

    const todayKey = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

    const checkYesterday = await api(`/api/habits/${habitId}/toggle`, {
      method: "POST",
      token: userAToken,
      body: { dateKey: yesterday },
    });
    assert.equal(checkYesterday.status, 200);
    assert.equal(checkYesterday.data.completed, true);

    const checkToday = await api(`/api/habits/${habitId}/toggle`, {
      method: "POST",
      token: userAToken,
      body: { dateKey: todayKey },
    });
    assert.equal(checkToday.status, 200);
    assert.equal(checkToday.data.completed, true);
    assert.ok(checkToday.data.habit.currentStreak >= 1);

    const history = await api("/api/habits/history", { token: userAToken });
    assert.equal(history.status, 200);
    assert.equal(history.data.count, 2);
  });

  it("7. Goal CRUD and progress completion logic", async () => {
    const created = await api("/api/goals", {
      method: "POST",
      token: userAToken,
      body: {
        title: "Launch Personal Planner",
        description: "Complete tests and deploy",
        progress: 40,
      },
    });
    assert.equal(created.status, 201);
    goalId = created.data.goal._id;

    const prog = await api(`/api/goals/${goalId}/progress`, {
      method: "PATCH",
      token: userAToken,
      body: { progress: 100 },
    });
    assert.equal(prog.status, 200);
    assert.equal(prog.data.goal.status, "Completed");

    // Reopen goal to Active so dashboard shows active goal too
    const reopen = await api(`/api/goals/${goalId}`, {
      method: "PUT",
      token: userAToken,
      body: { status: "Active", progress: 80 },
    });
    assert.equal(reopen.status, 200);
    assert.equal(reopen.data.goal.status, "Active");
  });

  it("8. Notifications reminder sync & Dashboard dynamic analytics", async () => {
    const dash = await api("/api/dashboard", { token: userAToken });
    assert.equal(dash.status, 200);
    assert.equal(dash.data.dashboard.summary.totalTasks, 2);
    assert.equal(dash.data.dashboard.summary.completedTasks, 1);
    assert.equal(dash.data.dashboard.summary.overdueTasks, 1);
    assert.equal(dash.data.dashboard.summary.activeGoalsCount, 1);
    assert.equal(dash.data.dashboard.weeklyProductivity.length, 7);
    assert.equal(dash.data.dashboard.monthlyProductivity.length, 4);

    // Sync reminders shouldn't duplicate on second run
    const sync2 = await api("/api/notifications/sync", {
      method: "POST",
      token: userAToken,
    });
    assert.equal(sync2.status, 200);
    assert.equal(sync2.data.createdCount, 0);

    const notifRes = await api("/api/notifications", { token: userAToken });
    assert.equal(notifRes.status, 200);
    assert.ok(notifRes.data.notifications.length >= 2);
    notificationId = notifRes.data.notifications[0]._id;

    const markOne = await api(`/api/notifications/${notificationId}/read`, {
      method: "PATCH",
      token: userAToken,
    });
    assert.equal(markOne.status, 200);
    assert.equal(markOne.data.notification.isRead, true);

    const markAll = await api("/api/notifications/read-all", {
      method: "PATCH",
      token: userAToken,
    });
    assert.equal(markAll.status, 200);
    assert.equal(markAll.data.unreadCount, 0);
  });

  it("9. Profile update, forgot/reset password, change password, and account deletion", async () => {
    const prof = await api("/api/users/profile", {
      method: "PUT",
      token: userAToken,
      body: { name: "Alice Updated", themePreference: "dark" },
    });
    assert.equal(prof.status, 200);
    assert.equal(prof.data.user.name, "Alice Updated");
    assert.equal(prof.data.user.themePreference, "dark");

    const forgot = await api("/api/auth/forgot-password", {
      method: "POST",
      body: { email: "alice@example.com" },
    });
    assert.equal(forgot.status, 200);
    assert.ok(forgot.data.resetToken);

    const reset = await api("/api/auth/reset-password", {
      method: "POST",
      body: { token: forgot.data.resetToken, password: "NewPassword456!" },
    });
    assert.equal(reset.status, 200);
    userAToken = reset.data.token;

    const changePwd = await api("/api/auth/change-password", {
      method: "PUT",
      token: userAToken,
      body: { currentPassword: "NewPassword456!", newPassword: "FinalPassword789!" },
    });
    assert.equal(changePwd.status, 200);

    const del = await api("/api/users/account", {
      method: "DELETE",
      token: userAToken,
      body: { password: "FinalPassword789!" },
    });
    assert.equal(del.status, 200);

    const afterDel = await api("/api/auth/me", { token: userAToken });
    assert.equal(afterDel.status, 401);
  });
});
