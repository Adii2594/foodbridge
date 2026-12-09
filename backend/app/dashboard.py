from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session
from .db import get_db
from .donations import donation_dict, expire_stale
from .models import Donation, FoodRequest, Notification, User
from .requests import request_dict
from .security import require_role
from .services.scoring import reliability
from .services.status import ACTIVE_DONATION, PENDING_DONATION

router = APIRouter()


def activity(db, user):
    rows = db.scalars(select(Notification).where(Notification.user_id == user.id).order_by(Notification.id.desc()).limit(6))
    return [n.to_dict() for n in rows]


def count(db, model, *where):
    return db.scalar(select(func.count()).select_from(model).where(*where)) or 0


@router.get("/dashboard")
def dashboard(db: Session = Depends(get_db), user: User = Depends(require_role("donor", "ngo"))):
    expire_stale(db)
    if user.role == "donor":
        mine = Donation.donor_id == user.id
        recent = db.scalars(select(Donation).where(mine).order_by(Donation.created_at.desc()).limit(5))
        awaiting = db.scalars(select(FoodRequest).where(FoodRequest.donor_id == user.id, FoodRequest.status == "pending").order_by(FoodRequest.id.desc()).limit(5))
        cache = {}
        return {
            "stats": {"total": count(db, Donation, mine), "active": count(db, Donation, mine, Donation.status.in_(ACTIVE_DONATION)),
                      "completed": count(db, Donation, mine, Donation.status == "completed"),
                      "pending": count(db, Donation, mine, Donation.status.in_(PENDING_DONATION)),
                      "requestsAwaiting": count(db, FoodRequest, FoodRequest.donor_id == user.id, FoodRequest.status == "pending")},
            "recentDonations": [donation_dict(db, d, user, cache) for d in recent],
            "pendingRequests": [request_dict(db, r, user) for r in awaiting],
            "reliability": reliability(db, user), "activity": activity(db, user),
        }
    mine = FoodRequest.ngo_id == user.id
    recent = db.scalars(select(FoodRequest).where(mine).order_by(FoodRequest.id.desc()).limit(5))
    return {
        "stats": {"availableFood": count(db, Donation, Donation.status == "available"),
                  "totalRequests": count(db, FoodRequest, mine),
                  "approvedRequests": count(db, FoodRequest, mine, FoodRequest.status.in_(["accepted", "ready_for_pickup", "collected", "completed"])),
                  "pendingRequests": count(db, FoodRequest, mine, FoodRequest.status == "pending"),
                  "completedCollections": count(db, FoodRequest, mine, FoodRequest.status == "completed"),
                  "inProgress": count(db, FoodRequest, mine, FoodRequest.status.in_(["accepted", "ready_for_pickup", "collected"]))},
        "recentRequests": [request_dict(db, r, user) for r in recent], "activity": activity(db, user),
    }
