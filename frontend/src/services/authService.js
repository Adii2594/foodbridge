import api from "./api";

export const authService = {
  login: (email, password) => api.post("/auth/login", { email, password }).then((r) => r.data),
  register: (payload) => api.post("/auth/register", payload).then((r) => r.data),
  me: () => api.get("/auth/me").then((r) => r.data),
  pendingNgos: () => api.get("/admin/ngos").then((r) => r.data),
  verifyNgo: (id) => api.patch(`/admin/ngos/${id}/verify`).then((r) => r.data),
};
