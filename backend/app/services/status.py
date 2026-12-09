from fastapi import HTTPException

LABELS = {
    "draft": "Draft", "submitted": "Submitted", "pending_review": "Pending review", "needs_info": "Needs more information",
    "on_hold": "On hold", "approved": "Approved for further handling", "rejected": "Rejected",
    "available": "Available for request", "requested": "Requested", "accepted": "Accepted by donor",
    "ready_for_pickup": "Ready for pickup", "collected": "Collected", "completed": "Completed",
    "cancelled": "Cancelled", "expired": "Expired", "pending": "Pending",
}

_REVIEWABLE = {"approved", "rejected", "needs_info", "on_hold", "cancelled", "expired"}
DONATION_TRANSITIONS = {
    "draft": {"submitted", "cancelled"},
    "submitted": {"pending_review"} | _REVIEWABLE,
    "pending_review": _REVIEWABLE,
    "needs_info": {"submitted", "cancelled", "expired"},
    "on_hold": {"approved", "rejected", "needs_info", "cancelled", "expired"},
    "approved": {"available", "rejected", "on_hold", "cancelled", "expired"},
    "available": {"requested", "on_hold", "cancelled", "expired"},
    "requested": {"available", "accepted", "cancelled"},
    "accepted": {"ready_for_pickup", "available", "cancelled"},
    "ready_for_pickup": {"collected", "rejected", "cancelled"},
    "collected": {"completed"},
    "completed": set(), "rejected": set(), "cancelled": set(), "expired": set(),
}

REQUEST_TRANSITIONS = {
    "pending": {"accepted", "rejected", "cancelled"},
    "accepted": {"ready_for_pickup", "cancelled"},
    "ready_for_pickup": {"collected", "rejected", "cancelled"},
    "collected": {"completed"},
    "completed": set(), "rejected": set(), "cancelled": set(),
}

# Statuses in which a donation is still "in play"
ACTIVE_DONATION = ("available", "requested", "accepted", "ready_for_pickup", "collected")
PENDING_DONATION = ("draft", "submitted", "pending_review", "needs_info", "on_hold", "approved")
NGO_CAN_SEE = ("available", "requested", "accepted", "ready_for_pickup", "collected", "completed")


def move(obj, new_status, table):
    """Change status only along an allowed edge; raises 409 otherwise."""
    if new_status not in table.get(obj.status, set()):
        raise HTTPException(409, f"Status is '{LABELS.get(obj.status, obj.status)}', which can't change to '{LABELS.get(new_status, new_status)}'.")
    obj.status = new_status
