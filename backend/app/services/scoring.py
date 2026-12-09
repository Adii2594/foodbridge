"""Donor reliability score: a transparent 0-100 internal indicator.

It summarises a donor's record. It says NOTHING about whether a particular donation is safe:
every donation is screened on its own.
"""
from sqlalchemy import func, select
from ..config import BUSINESS_DONOR_TYPES
from ..models import Donation, DonorProfile, Handover, NgoFeedback

DETAIL_FIELDS = ("description", "food_category", "meals_count", "allergens", "packaging",
                 "storage_temp_c", "transport_info", "handling_info", "image_doc_id", "prepared_at")
NOT_REVIEWED = ("draft", "submitted", "pending_review", "needs_info", "on_hold", "cancelled", "expired")
DISCLAIMER = "This score reflects past record only. It never guarantees that any donation is safe; each donation is screened separately."


def label_for(score):
    return "Strong record" if score >= 80 else "Good record" if score >= 60 else "Building history" if score >= 40 else "Needs attention"


def reliability(db, user):
    profile = db.get(DonorProfile, user.id)
    donor_type = profile.donor_type if profile else "other"
    parts = []

    if user.verification_status == "approved":
        parts.append(("Verification", 30, 30, "Business verification approved by an admin"))
    elif donor_type in BUSINESS_DONOR_TYPES:
        parts.append(("Verification", 0, 30, "Business verification not yet approved"))
    else:
        parts.append(("Verification", 10, 30, "Individual or non-licensed donor: no business licence required"))

    donations = db.scalars(select(Donation).where(Donation.donor_id == user.id, Donation.status != "draft")).all()
    if donations:
        frac = sum(sum(1 for f in DETAIL_FIELDS if getattr(d, f) not in (None, "")) / len(DETAIL_FIELDS) for d in donations) / len(donations)
        parts.append(("Information completeness", round(20 * frac, 1), 20, f"{round(frac * 100)}% of detail fields filled across {len(donations)} listings"))
    else:
        parts.append(("Information completeness", 10, 20, "No listings yet (neutral score)"))

    reviewed = [d for d in donations if d.status not in NOT_REVIEWED]
    if reviewed:
        rejected = sum(1 for d in reviewed if d.status == "rejected")
        parts.append(("Food-safety record", round(25 * (1 - rejected / len(reviewed)), 1), 25, f"{rejected} of {len(reviewed)} screened donations were rejected"))
    else:
        parts.append(("Food-safety record", 12.5, 25, "No screened donations yet (neutral score)"))

    avg = db.scalar(select(func.avg(NgoFeedback.overall)).where(NgoFeedback.donor_id == user.id))
    if avg is not None:
        parts.append(("NGO feedback", round(15 * avg / 5, 1), 15, f"Average overall rating {avg:.1f} / 5"))
    else:
        parts.append(("NGO feedback", 7.5, 15, "No feedback yet (neutral score)"))

    done = db.scalar(select(func.count()).select_from(Handover).where(Handover.donor_id == user.id, Handover.status == "completed")) or 0
    failed = db.scalar(select(func.count()).select_from(Handover).where(Handover.donor_id == user.id, Handover.status == "rejected")) or 0
    if done + failed:
        parts.append(("Handover history", round(10 * done / (done + failed), 1), 10, f"{done} completed, {failed} rejected at pickup"))
    else:
        parts.append(("Handover history", 5, 10, "No handovers yet (neutral score)"))

    score = round(sum(p[1] for p in parts))
    return {"score": score, "label": label_for(score), "disclaimer": DISCLAIMER,
            "breakdown": [{"label": a, "points": b, "max": c, "note": d} for a, b, c, d in parts]}
