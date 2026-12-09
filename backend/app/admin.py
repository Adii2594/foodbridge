from collections import Counter
from datetime import timedelta
from typing import Literal, Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session
from .db import get_db, utcnow
from .models import AuditLog, ContactMessage, Donation, FoodRequest, Handover, NgoFeedback, User, Verification
from .security import require_role
from .services.notify import audit, notify
from .services.profiles import get_profile, latest_documents, user_summary
from .services.scoring import reliability

router = APIRouter(prefix="/admin")
PASSED_REVIEW = ("approved", "available", "requested", "accepted", "ready_for_pickup", "collected", "completed")


class StatusIn(BaseModel):
    action: Literal["suspend", "reactivate"]
    reason: str = ""


def _count(db, model, *where):
    return db.scalar(select(func.count()).select_from(model).where(*where)) or 0


@router.get("/dashboard")
def dashboard(db: Session = Depends(get_db), _=Depends(require_role("admin"))):
    c = lambda model, *w: _count(db, model, *w)  # noqa: E731
    return {
        "donors": c(User, User.role == "donor"), "ngos": c(User, User.role == "ngo"),
        "verifiedDonors": c(User, User.role == "donor", User.verification_status == "approved"),
        "verifiedNgos": c(User, User.role == "ngo", User.verification_status == "approved"),
        "pendingVerifications": c(Verification, Verification.status == "pending"),
        "pendingFoodReviews": c(Donation, Donation.status.in_(["submitted", "pending_review"])),
        "totalDonations": c(Donation, Donation.status != "draft"),
        "approvedDonations": c(Donation, Donation.status.in_(PASSED_REVIEW)),
        "rejectedDonations": c(Donation, Donation.status == "rejected"),
        "completedDonations": c(Donation, Donation.status == "completed"),
        "totalRequests": c(FoodRequest), "openComplaints": c(NgoFeedback, NgoFeedback.complaint_status == "open"),
    }


@router.get("/users")
def list_users(role: Literal["donor", "ngo"], q: Optional[str] = None, db: Session = Depends(get_db), _=Depends(require_role("admin"))):
    stmt = select(User).where(User.role == role).order_by(User.id.desc())
    if q:
        like = f"%{q.strip()}%"
        stmt = stmt.where(or_(User.name.ilike(like), User.email.ilike(like), User.organization.ilike(like)))
    out = []
    for u in db.scalars(stmt):
        profile = get_profile(db, u)
        row = {**user_summary(u), "profile": profile.to_dict() if profile else None}
        if role == "donor":
            r = reliability(db, u)
            row["reliability"] = {"score": r["score"], "label": r["label"]}
            row["donations"] = _count(db, Donation, Donation.donor_id == u.id, Donation.status != "draft")
        else:
            row["requests"] = _count(db, FoodRequest, FoodRequest.ngo_id == u.id)
        out.append(row)
    db.commit()
    return out


@router.get("/users/{user_id}")
def user_detail(user_id: int, db: Session = Depends(get_db), _=Depends(require_role("admin"))):
    u = db.get(User, user_id)
    if not u or u.role == "admin":
        raise HTTPException(404, "User not found")
    profile = get_profile(db, u)
    history = db.scalars(select(Verification).where(Verification.user_id == u.id).order_by(Verification.id.desc()))
    data = {**user_summary(u), "profile": profile.to_dict() if profile else None, "documents": latest_documents(db, u.id),
            "verificationHistory": [v.to_dict() for v in history]}
    if u.role == "donor":
        data["reliability"] = reliability(db, u)
    db.commit()
    return data


@router.patch("/users/{user_id}/status")
def set_status(user_id: int, body: StatusIn, db: Session = Depends(get_db), admin: User = Depends(require_role("admin"))):
    u = db.get(User, user_id)
    if not u or u.role == "admin":
        raise HTTPException(404, "User not found")
    if body.action == "suspend":
        if len(body.reason.strip()) < 5:
            raise HTTPException(422, "Give a reason for suspending this account.")
        u.account_status = "suspended"
        notify(db, u.id, "Your account was suspended", body.reason.strip())
    else:
        u.account_status = "active"
        notify(db, u.id, "Your account was reactivated", "")
    audit(db, admin, f"user.{body.action}", "user", u.id, reason=body.reason.strip())
    db.commit()
    return user_summary(u)


@router.get("/reports")
def reports(db: Session = Depends(get_db), _=Depends(require_role("admin"))):
    grouped = lambda col: {k: v for k, v in db.execute(select(col, func.count()).group_by(col)).all()}  # noqa: E731
    since = utcnow() - timedelta(days=183)
    months = Counter(d.strftime("%Y-%m") for d in db.scalars(select(Donation.created_at).where(Donation.created_at >= since, Donation.status != "draft")))
    return {
        "donationsByStatus": grouped(Donation.status), "requestsByStatus": grouped(FoodRequest.status),
        "handoversByStatus": grouped(Handover.status), "donationsByMonth": dict(sorted(months.items())),
        "mealsCompleted": db.scalar(select(func.coalesce(func.sum(Donation.meals_count), 0)).where(Donation.status == "completed")) or 0,
        "averageRating": db.scalar(select(func.avg(NgoFeedback.overall))),
        "openComplaints": _count(db, NgoFeedback, NgoFeedback.complaint_status == "open"),
    }


@router.get("/audit-logs")
def audit_logs(db: Session = Depends(get_db), _=Depends(require_role("admin"))):
    names = {u.id: u.organization or u.name for u in db.scalars(select(User))}
    rows = db.scalars(select(AuditLog).order_by(AuditLog.id.desc()).limit(100))
    return [{**r.to_dict(), "actor": names.get(r.actor_id)} for r in rows]


@router.get("/contact-messages")
def contact_messages(db: Session = Depends(get_db), _=Depends(require_role("admin"))):
    return [m.to_dict() for m in db.scalars(select(ContactMessage).order_by(ContactMessage.id.desc()).limit(100))]
