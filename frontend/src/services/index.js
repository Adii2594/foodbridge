import api from "./api";

const get = (url, params) => api.get(url, { params }).then((r) => r.data);
const post = (url, body, params) => api.post(url, body, { params }).then((r) => r.data);
const patch = (url, body) => api.patch(url, body).then((r) => r.data);

export const authService = {
  login: (email, password) => post("/auth/login", { email, password }),
  register: (payload) => post("/auth/register", payload),
  me: () => get("/auth/me"),
  updateProfile: (payload) => patch("/auth/profile", payload),
  changePassword: (currentPassword, newPassword) => post("/auth/change-password", { currentPassword, newPassword }),
};

export const verificationService = {
  submit: () => post("/verification/submit"),
  mine: () => get("/verification/me"),
  adminList: (params) => get("/admin/verifications", params),
  review: (id, body) => patch(`/admin/verifications/${id}`, body),
};

export const donationService = {
  list: () => get("/donations"),
  get: (id) => get(`/donations/${id}`),
  create: (payload, submit) => post("/donations", payload, { submit }),
  update: (id, payload, submit) => api.put(`/donations/${id}`, payload, { params: { submit } }).then((r) => r.data),
  submit: (id) => post(`/donations/${id}/submit`),
  cancel: (id) => patch(`/donations/${id}/cancel`),
  adminList: (params) => get("/admin/donations", params),
  startReview: (id) => post(`/admin/donations/${id}/start-review`),
  review: (id, body) => post(`/admin/donations/${id}/review`, body),
  release: (id) => post(`/admin/donations/${id}/release`),
};

export const requestService = {
  list: () => get("/requests"),
  create: (donationId, message) => post(`/donations/${donationId}/requests`, { message }),
  act: (id, action) => patch(`/requests/${id}`, { action }),
  ready: (id) => post(`/requests/${id}/ready`),
  inspect: (id, body) => post(`/requests/${id}/inspect`, body),
  complete: (id) => post(`/requests/${id}/complete`),
  handovers: () => get("/handovers"),
};

export const feedbackService = {
  list: (complaints = false) => get("/feedback", { complaints }),
  give: (requestId, body) => post(`/requests/${requestId}/feedback`, body),
  review: (id, body) => patch(`/admin/feedback/${id}`, body),
};

export const notificationService = {
  list: () => get("/notifications"),
  readAll: () => post("/notifications/read-all"),
  read: (id) => patch(`/notifications/${id}/read`),
};

export const adminService = {
  dashboard: () => get("/admin/dashboard"),
  users: (role, q) => get("/admin/users", { role, q }),
  user: (id) => get(`/admin/users/${id}`),
  setStatus: (id, action, reason) => patch(`/admin/users/${id}/status`, { action, reason }),
  reports: () => get("/admin/reports"),
  auditLogs: () => get("/admin/audit-logs"),
  contactMessages: () => get("/admin/contact-messages"),
};

export const dashboardService = { get: () => get("/dashboard") };
export const contactService = { send: (body) => post("/contact", body) };
