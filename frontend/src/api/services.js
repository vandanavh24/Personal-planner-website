import apiClient from "./client";

export const authApi = {
  register: (payload) => apiClient.post("/auth/register", payload).then((r) => r.data),
  login: (payload) => apiClient.post("/auth/login", payload).then((r) => r.data),
  logout: () => apiClient.post("/auth/logout").then((r) => r.data),
  me: () => apiClient.get("/auth/me").then((r) => r.data),
  forgotPassword: (payload) => apiClient.post("/auth/forgot-password", payload).then((r) => r.data),
  resetPassword: (payload) => apiClient.post("/auth/reset-password", payload).then((r) => r.data),
  changePassword: (payload) => apiClient.put("/auth/change-password", payload).then((r) => r.data),
};

export const userApi = {
  getProfile: () => apiClient.get("/users/profile").then((r) => r.data),
  updateProfile: (payload) => apiClient.put("/users/profile", payload).then((r) => r.data),
  uploadAvatar: (file) => {
    const formData = new FormData();
    formData.append("avatar", file);
    return apiClient
      .post("/users/avatar", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },
  deleteAccount: (password) =>
    apiClient.delete("/users/account", { data: { password } }).then((r) => r.data),
};

export const dashboardApi = {
  get: () => apiClient.get("/dashboard").then((r) => r.data),
};

export const tasksApi = {
  list: (params) => apiClient.get("/tasks", { params }).then((r) => r.data),
  create: (payload) => apiClient.post("/tasks", payload).then((r) => r.data),
  update: (id, payload) => apiClient.put(`/tasks/${id}`, payload).then((r) => r.data),
  toggle: (id) => apiClient.patch(`/tasks/${id}/toggle`).then((r) => r.data),
  remove: (id) => apiClient.delete(`/tasks/${id}`).then((r) => r.data),
};

export const eventsApi = {
  list: (params) => apiClient.get("/events", { params }).then((r) => r.data),
  create: (payload) => apiClient.post("/events", payload).then((r) => r.data),
  update: (id, payload) => apiClient.put(`/events/${id}`, payload).then((r) => r.data),
  remove: (id) => apiClient.delete(`/events/${id}`).then((r) => r.data),
};

export const habitsApi = {
  list: (params) => apiClient.get("/habits", { params }).then((r) => r.data),
  history: (params) => apiClient.get("/habits/history", { params }).then((r) => r.data),
  create: (payload) => apiClient.post("/habits", payload).then((r) => r.data),
  update: (id, payload) => apiClient.put(`/habits/${id}`, payload).then((r) => r.data),
  toggle: (id, payload = {}) => apiClient.post(`/habits/${id}/toggle`, payload).then((r) => r.data),
  remove: (id) => apiClient.delete(`/habits/${id}`).then((r) => r.data),
};

export const goalsApi = {
  list: (params) => apiClient.get("/goals", { params }).then((r) => r.data),
  create: (payload) => apiClient.post("/goals", payload).then((r) => r.data),
  update: (id, payload) => apiClient.put(`/goals/${id}`, payload).then((r) => r.data),
  updateProgress: (id, progress) =>
    apiClient.patch(`/goals/${id}/progress`, { progress }).then((r) => r.data),
  remove: (id) => apiClient.delete(`/goals/${id}`).then((r) => r.data),
};

export const notificationsApi = {
  list: (params) => apiClient.get("/notifications", { params }).then((r) => r.data),
  sync: () => apiClient.post("/notifications/sync").then((r) => r.data),
  markRead: (id) => apiClient.patch(`/notifications/${id}/read`).then((r) => r.data),
  markAllRead: () => apiClient.patch("/notifications/read-all").then((r) => r.data),
  remove: (id) => apiClient.delete(`/notifications/${id}`).then((r) => r.data),
};
