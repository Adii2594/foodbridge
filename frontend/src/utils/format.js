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
  draft: "Draft", submitted: "Submitted", pending_review: "Pending review", needs_info: "Needs more information",
  on_hold: "On hold", approved: "Approved", rejected: "Rejected", available: "Available",
  requested: "Requested", accepted: "Accepted by donor", ready_for_pickup: "Ready for pickup", collected: "Collected",
  completed: "Completed", cancelled: "Cancelled", expired: "Expired", pending: "Pending",
  not_required: "Not required", not_submitted: "Not submitted", active: "Active", suspended: "Suspended",
  open: "Open", reviewed: "Reviewed", action_taken: "Action taken", dismissed: "Dismissed", none: "None",
};

export const STATUS_TONE = {
  approved: "green", available: "green", accepted: "green", completed: "green", active: "green", reviewed: "green", action_taken: "green",
  pending: "orange", submitted: "orange", pending_review: "orange", requested: "orange", needs_info: "orange", on_hold: "orange",
  ready_for_pickup: "orange", collected: "orange", not_submitted: "orange", open: "orange",
  draft: "grey", cancelled: "grey", expired: "grey", not_required: "grey", dismissed: "grey", none: "grey",
  rejected: "red", suspended: "red",
};

export const toIso = (localValue) => (localValue ? new Date(localValue).toISOString() : undefined);

// value for <input type="datetime-local">
export function toLocalInputValue(date = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
