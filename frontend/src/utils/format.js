export const formatQty = (n) => Number(n).toLocaleString(undefined, { maximumFractionDigits: 2 });

export const formatDateTime = (iso) =>
  iso ? new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "";

export const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "";

export const initials = (name = "") =>
  name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("") || "?";

// "3h 20m left" plus an urgency level used for colouring
export function timeLeft(iso) {
  const mins = Math.round((new Date(iso) - Date.now()) / 60000);
  if (mins <= 0) return { text: "Expired", level: "gone" };
  const h = Math.floor(mins / 60);
  const text = h >= 24 ? `${Math.floor(h / 24)}d ${h % 24}h left` : h > 0 ? `${h}h ${mins % 60}m left` : `${mins}m left`;
  return { text, level: mins < 120 ? "urgent" : mins < 480 ? "soon" : "ok" };
}

export const STATUS_LABEL = {
  available: "Available", claimed: "Fully claimed", completed: "Completed", expired: "Expired", cancelled: "Cancelled",
  pending: "Pending", accepted: "Accepted", picked_up: "Picked up", rejected: "Rejected",
};

export const STATUS_TONE = {
  available: "green", completed: "green", accepted: "green", picked_up: "green",
  pending: "orange", claimed: "orange",
  expired: "grey", cancelled: "grey", rejected: "red",
};

// value for <input type="datetime-local">
export function toLocalInputValue(date = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
