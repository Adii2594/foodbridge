import api from "./api";

export const requestService = {
  list: () => api.get("/requests").then((r) => r.data),
  create: (donationId, payload) => api.post(`/donations/${donationId}/requests`, payload).then((r) => r.data),
  // action: "accept" | "reject" | "pickup" | "complete"
  act: (id, action) => api.patch(`/requests/${id}`, { action }).then((r) => r.data),
};
