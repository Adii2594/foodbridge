import json
from datetime import datetime
from typing import Literal, Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import or_, select, update
from sqlalchemy.orm import Session
from .db import get_db, to_naive_utc, utcnow
from .models import Document, Donation, DonorProfile, FoodQualityReview, FoodRequest, User
from .security import current_user, require_role
from .services.notify import audit, notify, notify_admins
from .services.profiles import is_business_donor
from .services.safety import safety_gaps
from .services.scoring import reliability
from .services.status import DONATION_TRANSITIONS, NGO_CAN_SEE, move

router = APIRouter()

FIELD_MAP = {
    "foodType": "food_type", "foodCategory": "food_category", "description": "description", "quantity": "quantity",
    "unit": "unit", "mealsCount": "meals_count", "dietType": "diet_type", "preparedAt": "prepared_at",
    "expiresAt": "expires_at", "allergens": "allergens", "packaging": "packaging", "storageMethod": "storage_method",
    "storageTempC": "storage_temp_c", "transportInfo": "transport_info", "handlingInfo": "handling_info",
    "pickupAddress": "pickup_address", "imageId": "image_doc_id",
}
EXPIRABLE = ("submitted", "pending_review", "needs_info", "on_hold", "approved", "available")
REVIEW_CHECKS = ("preparationInfo", "storageTemperature", "packaging", "labels", "allergens", "useBy", "completeness")


class DonationIn(BaseModel):
    foodType: str = Field(min_length=2)
    quantity: float = Field(gt=0)
    unit: Literal["kg", "meals", "packets", "litres"] = "meals"
    expiresAt: datetime  # use-by / last consumption time
    pickupAddress: str = Field(min_length=3)
    foodCategory: Optional[Literal["cooked_meal", "bakery", "fruits_vegetables", "dairy", "packaged", "beverages", "other"]] = None
    description: Optional[str] = None
    mealsCount: Optional[int] = Field(default=None, gt=0)
    dietType: Optional[Literal["veg", "non_veg"]] = None
    preparedAt: Optional[datetime] = None
    allergens: Optional[str] = None
    packaging: Optional[Literal["sealed_food_grade", "covered_food_grade", "insulated_container", "open_or_non_food_grade"]] = None
    storageMethod: Optional[Literal["refrigerated", "hot_held", "other"]] = None
    storageTempC: Optional[float] = Field(default=None, ge=-30, le=120)
    transportInfo: Optional[str] = None
    handlingInfo: Optional[str] = None
    imageId: Optional[int] = None


class ReviewIn(BaseModel):
    decision: Literal["approve", "reject", "needs_info", "hold"]
    notes: str = ""
    checklist: dict[str, bool] = {}


def expire_stale(db: Session):
    db.execute(update(Donation).where(Donation.status.in_(EXPIRABLE), Donation.expires_at < utcnow()).values(status="expired"))
    db.commit()


def apply_fields(db, d: Donation, body: DonationIn, user):
    data = body.model_dump(exclude_unset=True)
    for key, value in data.items():
        if key in ("preparedAt", "expiresAt") and value is not None:
            if value.tzinfo is None:
                raise HTTPException(422, f"{key} must include a timezone")
            value = to_naive_utc(value)
        if key == "imageId" and value is not None:
            doc = db.get(Document, value)
            if not doc or doc.owner_id != user.id or doc.doc_type != "food_image":
                raise HTTPException(422, "That food photo wasn't found. Upload it again.")
        if isinstance(value, str):
            value = value.strip()
        setattr(d, FIELD_MAP[key], value)
    if "quantity" in data:
        d.remaining = d.quantity
    if d.expires_at and d.expires_at <= utcnow():
        raise HTTPException(422, "The use-by time must be in the future")


def screen_for_submission(d: Donation):
    gaps = safety_gaps(d)
    if gaps:
        raise HTTPException(422, "This donation can't be submitted yet. " + "; ".join(gaps) + ".")


def donation_dict(db, d, viewer, cache):
    data = d.to_dict()
    donor = cache.setdefault(("user", d.donor_id), db.get(User, d.donor_id))
    profile = db.get(DonorProfile, d.donor_id)
    data["donorType"] = profile.donor_type if profile else None
    data["donorVerification"] = donor.verification_status if donor else None
    if ("score", d.donor_id) not in cache and donor:
        r = reliability(db, donor)
        cache[("score", d.donor_id)] = {"score": r["score"], "label": r["label"]}
    data["donorScore"] = cache.get(("score", d.donor_id))
    if viewer.role in ("donor", "admin"):
        data["safetyGaps"] = safety_gaps(d) if d.status in ("draft", "needs_info", "submitted", "pending_review", "on_hold") else []
    return data


def get_donation_for(db, donation_id, user) -> Donation:
    d = db.get(Donation, donation_id)
    if not d:
        raise HTTPException(404, "Donation not found")
    if user.role == "admin" or d.donor_id == user.id:
        return d
    if user.role == "ngo":
        mine = db.scalar(select(FoodRequest.id).where(FoodRequest.donation_id == d.id, FoodRequest.ngo_id == user.id))
        if d.status in NGO_CAN_SEE and (d.status == "available" or mine):
            return d
    raise HTTPException(404, "Donation not found")


@router.post("/donations")
def create_donation(body: DonationIn, submit: bool = False, db: Session = Depends(get_db),
                    user: User = Depends(require_role("donor"))):
    d = Donation(donor_id=user.id, donor_name=user.organization or user.name, food_type="", quantity=body.quantity,
                 remaining=body.quantity, unit=body.unit, expires_at=utcnow(), pickup_address="", status="draft")
    apply_fields(db, d, body, user)
    if submit:
        screen_for_submission(d)
        move(d, "submitted", DONATION_TRANSITIONS)
        d.submitted_at = utcnow()
    db.add(d)
    db.flush()
    if submit:
        notify_admins(db, "New donation to review", f"{d.donor_name} submitted “{d.food_type}”.", "/admin/food-verification")
    audit(db, user, "donation.created", "donation", d.id, submitted=submit)
    db.commit()
    return donation_dict(db, d, user, {})


@router.put("/donations/{donation_id}")
def update_donation(donation_id: int, body: DonationIn, submit: bool = False, db: Session = Depends(get_db),
                    user: User = Depends(require_role("donor"))):
    d = db.get(Donation, donation_id)
    if not d or d.donor_id != user.id:
        raise HTTPException(404, "Donation not found")
    if d.status not in ("draft", "needs_info"):
        raise HTTPException(409, "Only drafts and donations needing more information can be edited")
    apply_fields(db, d, body, user)
    if submit:
        screen_for_submission(d)
        move(d, "submitted", DONATION_TRANSITIONS)
        d.submitted_at, d.review_note = utcnow(), None
        notify_admins(db, "Donation resubmitted", f"{d.donor_name} updated “{d.food_type}”.", "/admin/food-verification")
    audit(db, user, "donation.updated", "donation", d.id, submitted=submit)
    db.commit()
    return donation_dict(db, d, user, {})


@router.post("/donations/{donation_id}/submit")
def submit_donation(donation_id: int, db: Session = Depends(get_db), user: User = Depends(require_role("donor"))):
    d = db.get(Donation, donation_id)
    if not d or d.donor_id != user.id:
        raise HTTPException(404, "Donation not found")
    screen_for_submission(d)
    move(d, "submitted", DONATION_TRANSITIONS)
    d.submitted_at, d.review_note = utcnow(), None
    notify_admins(db, "New donation to review", f"{d.donor_name} submitted “{d.food_type}”.", "/admin/food-verification")
    audit(db, user, "donation.submitted", "donation", d.id)
    db.commit()
    return donation_dict(db, d, user, {})


@router.patch("/donations/{donation_id}/cancel")
def cancel_donation(donation_id: int, db: Session = Depends(get_db), user: User = Depends(require_role("donor"))):
    d = db.get(Donation, donation_id)
    if not d or d.donor_id != user.id:
        raise HTTPException(404, "Donation not found")
    move(d, "cancelled", DONATION_TRANSITIONS)
    open_requests = db.scalars(select(FoodRequest).where(FoodRequest.donation_id == d.id,
                                                         FoodRequest.status.in_(["pending", "accepted", "ready_for_pickup"])))
    for r in open_requests:
        r.status = "cancelled"
        notify(db, r.ngo_id, "Donation cancelled", f"The donor cancelled “{d.food_type}”.", "/ngo/requests")
    audit(db, user, "donation.cancelled", "donation", d.id)
    db.commit()
    return {"ok": True}


@router.get("/donations")
def list_donations(db: Session = Depends(get_db), user: User = Depends(current_user)):
    expire_stale(db)
    if user.role == "donor":
        q = select(Donation).where(Donation.donor_id == user.id).order_by(Donation.created_at.desc())
    elif user.role == "ngo":
        q = select(Donation).where(Donation.status == "available").order_by(Donation.expires_at)
    else:
        q = select(Donation).order_by(Donation.created_at.desc())
    cache = {}
    return [donation_dict(db, d, user, cache) for d in db.scalars(q)]


@router.get("/donations/{donation_id}")
def donation_detail(donation_id: int, db: Session = Depends(get_db), user: User = Depends(current_user)):
    d = get_donation_for(db, donation_id, user)
    data = donation_dict(db, d, user, {})
    if user.role in ("donor", "admin"):
        data["reviews"] = [r.to_dict() for r in db.scalars(select(FoodQualityReview).where(FoodQualityReview.donation_id == d.id).order_by(FoodQualityReview.id.desc()))]
    return data


# ---------------- admin: food donation verification ----------------
@router.get("/admin/donations")
def admin_list(status: Optional[str] = None, q: Optional[str] = None, db: Session = Depends(get_db),
               admin: User = Depends(require_role("admin"))):
    expire_stale(db)
    stmt = select(Donation).order_by(Donation.created_at.desc())
    if status:
        stmt = stmt.where(Donation.status.in_(status.split(",")))
    if q:
        like = f"%{q.strip()}%"
        stmt = stmt.where(or_(Donation.food_type.ilike(like), Donation.donor_name.ilike(like)))
    cache = {}
    return [donation_dict(db, d, admin, cache) for d in db.scalars(stmt)]


@router.post("/admin/donations/{donation_id}/start-review")
def start_review(donation_id: int, db: Session = Depends(get_db), admin: User = Depends(require_role("admin"))):
    d = db.get(Donation, donation_id)
    if not d:
        raise HTTPException(404, "Donation not found")
    if d.status == "submitted":
        move(d, "pending_review", DONATION_TRANSITIONS)
        db.commit()
    return {"status": d.status}


@router.post("/admin/donations/{donation_id}/review")
def review(donation_id: int, body: ReviewIn, db: Session = Depends(get_db), admin: User = Depends(require_role("admin"))):
    d = db.get(Donation, donation_id)
    if not d:
        raise HTTPException(404, "Donation not found")
    target = {"approve": "approved", "reject": "rejected", "needs_info": "needs_info", "hold": "on_hold"}[body.decision]
    notes = body.notes.strip()
    if target != "approved" and len(notes) < 5:
        raise HTTPException(422, "Add a note explaining your decision so the donor knows what to do.")
    if target == "approved":
        missing = [k for k in REVIEW_CHECKS if not body.checklist.get(k)]
        if missing:
            raise HTTPException(422, "Confirm every checklist item you have reviewed before approving. Not ticked: " + ", ".join(missing))
        gaps = safety_gaps(d)
        if gaps:
            raise HTTPException(409, "The submission has problems: " + "; ".join(gaps))
    move(d, target, DONATION_TRANSITIONS)
    d.review_note = notes or None
    db.add(FoodQualityReview(donation_id=d.id, reviewer_id=admin.id, decision=target, checklist=json.dumps(body.checklist), notes=notes))
    messages = {"approved": "Approved for further handling. An admin will release it to NGOs.", "rejected": "Rejected.",
                "needs_info": "More information is needed.", "on_hold": "Placed on hold."}
    notify(db, d.donor_id, f"“{d.food_type}”: {messages[target]}", notes, "/donor/donations")
    audit(db, admin, f"donation.{target}", "donation", d.id)
    db.commit()
    return donation_dict(db, d, admin, {})


@router.post("/admin/donations/{donation_id}/release")
def release(donation_id: int, db: Session = Depends(get_db), admin: User = Depends(require_role("admin"))):
    d = db.get(Donation, donation_id)
    if not d:
        raise HTTPException(404, "Donation not found")
    donor = db.get(User, d.donor_id)
    if is_business_donor(db.get(DonorProfile, d.donor_id)) and donor.verification_status != "approved":
        raise HTTPException(409, "This donor's FSSAI verification isn't approved yet, so the food can't be released to NGOs.")
    gaps = safety_gaps(d)
    if gaps:
        raise HTTPException(409, "Can't release: " + "; ".join(gaps))
    move(d, "available", DONATION_TRANSITIONS)
    notify(db, d.donor_id, f"“{d.food_type}” is now visible to verified NGOs", "", "/donor/donations")
    audit(db, admin, "donation.released", "donation", d.id)
    db.commit()
    return donation_dict(db, d, admin, {})
