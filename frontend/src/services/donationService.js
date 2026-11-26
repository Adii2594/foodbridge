import api from "./api";

export const donationService = {
  list: () => api.get("/donations").then((r) => r.data),
  create: (payload) => api.post("/donations", payload).then((r) => r.data),
  cancel: (id) => api.patch(`/donations/${id}/cancel`).then((r) => r.data),
};
