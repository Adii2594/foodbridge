from datetime import datetime
from typing import Literal, Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session
from .db import get_db, to_naive_utc, utcnow
from .models import Donation, FoodRequest, Handover, NgoFeedback, User
from .security import current_user, require_role, verified_ngo
from .services.notify import audit, notify, notify_admins
from .services.status import DONATION_TRANSITIONS, REQUEST_TRANSITIONS, move

router = APIRouter()
OPEN = ["pending", "accepted", "ready_for_pickup"]
SHARE_CONTACT = ("accepted", "ready_for_pickup", "collected", "completed")


class RequestIn(BaseModel):
    message: str = ""  # the whole donation is requested: one recipient per donation


class ActionIn(BaseModel):
    action: Literal["accept", "reject", "cancel"]


class InspectIn(BaseModel):
    packagingCondition: Literal["good", "acceptable", "poor"]
    appearanceCondition: Literal["good", "acceptable", "poor"]
    labelInfoPresent: bool
    storageTransportCondition: Literal["good", "acceptable", "poor"]
    decision: Literal["accepted", "rejected"]
    rejectionReason: str = ""
    remarks: str = ""
    pickupAt: datetime


def request_dict(db, r, viewer):
    data = r.to_dict()
    d = db.get(Donation, r.donation_id)
    data["donationStatus"] = d.status if d else None
    data["donorName"] = d.donor_name if d else None
    data["pickupAddress"] = d.pickup_address if d else None
    data["useBy"] = d.to_dict()["expiresAt"] if d else None
    if r.status in SHARE_CONTACT:  # contact details are shared only once a request is accepted
        other = db.get(User, r.donor_id if viewer.role == "ngo" else r.ngo_id)
        data["contact"] = {"name": other.name, "phone": other.phone} if other else None
    h = db.scalar(select(Handover).where(Handover.request_id == r.id))
    data["handover"] = h.to_dict() if h else None
    data["feedbackGiven"] = db.scalar(select(NgoFeedback.id).where(NgoFeedback.request_id == r.id)) is not None
    return data


def own_request(db, request_id, user, role_field):
    r = db.get(FoodRequest, request_id)
    if not r or getattr(r, role_field) != user.id:
        raise HTTPException(404, "Request not found")
    return r


@router.post("/donations/{donation_id}/requests")
def create_request(donation_id: int, body: RequestIn, db: Session = Depends(get_db), user: User = Depends(verified_ngo)):
    d = db.get(Donation, donation_id)
    if not d or d.status not in ("available", "requested") or d.expires_at <= utcnow():
        raise HTTPException(409, "This donation is no longer available")
    if db.scalar(select(FoodRequest.id).where(FoodRequest.donation_id == d.id, FoodRequest.ngo_id == user.id, FoodRequest.status.in_(OPEN))):
        raise HTTPException(409, "You already have an open request for this donation")
    r = FoodRequest(donation_id=d.id, donor_id=d.donor_id, ngo_id=user.id, ngo_name=user.organization or user.name,
                    food_type=d.food_type, unit=d.unit, quantity=d.quantity, message=body.message.strip())
    if d.status == "available":
        move(d, "requested", DONATION_TRANSITIONS)
    db.add(r)
    db.flush()
    notify(db, d.donor_id, "New food request", f"{r.ngo_name} requested “{d.food_type}”.", "/donor/donations")
    audit(db, user, "request.created", "request", r.id, donation_id=d.id)
    db.commit()
    return request_dict(db, r, user)


@router.get("/requests")
def list_requests(db: Session = Depends(get_db), user: User = Depends(current_user)):
    q = select(FoodRequest).order_by(FoodRequest.created_at.desc())
    if user.role == "donor":
        q = q.where(FoodRequest.donor_id == user.id)
    elif user.role == "ngo":
        q = q.where(FoodRequest.ngo_id == user.id)
    return [request_dict(db, r, user) for r in db.scalars(q)]


@router.patch("/requests/{request_id}")
def update_request(request_id: int, body: ActionIn, db: Session = Depends(get_db), user: User = Depends(current_user)):
    if body.action == "cancel":
        if user.role != "ngo":
            raise HTTPException(403, "Only the requesting NGO can cancel")
        r = own_request(db, request_id, user, "ngo_id")
        move(r, "cancelled", REQUEST_TRANSITIONS)
        d = db.get(Donation, r.donation_id)
        still_open = db.scalar(select(FoodRequest.id).where(FoodRequest.donation_id == d.id, FoodRequest.id != r.id, FoodRequest.status.in_(["pending", "accepted"])))
        if d.status in ("requested", "accepted") and not still_open:
            move(d, "available", DONATION_TRANSITIONS)
        notify(db, r.donor_id, "Request cancelled", f"{r.ngo_name} cancelled their request for “{r.food_type}”.", "/donor/donations")
    else:
        if user.role != "donor":
            raise HTTPException(403, "Only the donor can accept or reject requests")
        r = own_request(db, request_id, user, "donor_id")
        d = db.get(Donation, r.donation_id)
        if body.action == "accept":
            if d.expires_at <= utcnow():
                raise HTTPException(409, "This food has passed its use-by time")
            move(r, "accepted", REQUEST_TRANSITIONS)
            move(d, "accepted", DONATION_TRANSITIONS)
            for other in db.scalars(select(FoodRequest).where(FoodRequest.donation_id == d.id, FoodRequest.id != r.id, FoodRequest.status == "pending")):
                other.status = "rejected"
                notify(db, other.ngo_id, "Request not selected", f"“{d.food_type}” went to another NGO.", "/ngo/requests")
            notify(db, r.ngo_id, "Request accepted", f"{d.donor_name} accepted your request for “{d.food_type}”.", "/ngo/handovers")
        else:
            move(r, "rejected", REQUEST_TRANSITIONS)
            if d.status == "requested" and not db.scalar(select(FoodRequest.id).where(FoodRequest.donation_id == d.id, FoodRequest.id != r.id, FoodRequest.status == "pending")):
                move(d, "available", DONATION_TRANSITIONS)
            notify(db, r.ngo_id, "Request declined", f"The donor declined your request for “{d.food_type}”.", "/ngo/requests")
    audit(db, user, f"request.{body.action}", "request", r.id)
    db.commit()
    return request_dict(db, r, user)


@router.post("/requests/{request_id}/ready")
def mark_ready(request_id: int, db: Session = Depends(get_db), user: User = Depends(require_role("donor"))):
    r = own_request(db, request_id, user, "donor_id")
    d = db.get(Donation, r.donation_id)
    move(r, "ready_for_pickup", REQUEST_TRANSITIONS)
    move(d, "ready_for_pickup", DONATION_TRANSITIONS)
    notify(db, r.ngo_id, "Food ready for pickup", f"“{d.food_type}” is ready at {d.pickup_address}. Inspect it on collection.", "/ngo/handovers")
    audit(db, user, "request.ready", "request", r.id)
    db.commit()
    return request_dict(db, r, user)


@router.post("/requests/{request_id}/inspect")
def inspect(request_id: int, body: InspectIn, db: Session = Depends(get_db), user: User = Depends(verified_ngo)):
    r = own_request(db, request_id, user, "ngo_id")
    d = db.get(Donation, r.donation_id)
    if r.status != "ready_for_pickup":
        raise HTTPException(409, "The donor hasn't marked this food as ready for pickup yet")
    if body.pickupAt.tzinfo is None:
        raise HTTPException(422, "Pickup time must include a timezone")
    poor = "poor" in (body.packagingCondition, body.appearanceCondition, body.storageTransportCondition)
    if body.decision == "accepted" and (poor or not body.labelInfoPresent):
        raise HTTPException(422, "Packaging, appearance or storage is marked 'poor', or the label information is missing. Food in this condition should be rejected.")
    if body.decision == "rejected" and len(body.rejectionReason.strip()) < 5:
        raise HTTPException(422, "Give the reason for rejecting the food.")

    accepted = body.decision == "accepted"
    h = Handover(request_id=r.id, donation_id=d.id, donor_id=r.donor_id, ngo_id=user.id, packaging_condition=body.packagingCondition,
                 appearance_condition=body.appearanceCondition, label_info_present=body.labelInfoPresent,
                 storage_transport_condition=body.storageTransportCondition, decision=body.decision,
                 rejection_reason=body.rejectionReason.strip() or None, remarks=body.remarks.strip() or None,
                 pickup_at=to_naive_utc(body.pickupAt), status="collected" if accepted else "rejected")
    db.add(h)
    move(r, "collected" if accepted else "rejected", REQUEST_TRANSITIONS)
    move(d, "collected" if accepted else "rejected", DONATION_TRANSITIONS)
    if accepted:
        notify(db, r.donor_id, "Food collected", f"{r.ngo_name} inspected and collected “{d.food_type}”. Please confirm the handover.", "/donor/donations")
    else:
        notify(db, r.donor_id, "Food rejected at pickup", f"{r.ngo_name} rejected “{d.food_type}”: {h.rejection_reason}", "/donor/donations")
        notify_admins(db, "Food rejected at pickup", f"“{d.food_type}” from {d.donor_name} was rejected by {r.ngo_name}.", "/admin/handovers")
    audit(db, user, "handover.inspected", "request", r.id, decision=body.decision)
    db.commit()
    return request_dict(db, r, user)


@router.post("/requests/{request_id}/complete")
def complete(request_id: int, db: Session = Depends(get_db), user: User = Depends(require_role("donor"))):
    r = own_request(db, request_id, user, "donor_id")
    d = db.get(Donation, r.donation_id)
    move(r, "completed", REQUEST_TRANSITIONS)
    move(d, "completed", DONATION_TRANSITIONS)
    h = db.scalar(select(Handover).where(Handover.request_id == r.id))
    if h:
        h.status, h.completed_at = "completed", utcnow()
    notify(db, r.ngo_id, "Handover completed", f"Please share feedback on “{d.food_type}”.", "/ngo/handovers")
    audit(db, user, "handover.completed", "request", r.id)
    db.commit()
    return request_dict(db, r, user)


@router.get("/handovers")
def list_handovers(db: Session = Depends(get_db), user: User = Depends(current_user)):
    q = select(Handover).order_by(Handover.id.desc())
    if user.role == "donor":
        q = q.where(Handover.donor_id == user.id)
    elif user.role == "ngo":
        q = q.where(Handover.ngo_id == user.id)
    out = []
    for h in db.scalars(q):
        r, d = db.get(FoodRequest, h.request_id), db.get(Donation, h.donation_id)
        out.append({**h.to_dict(), "foodType": d.food_type, "donorName": d.donor_name, "ngoName": r.ngo_name,
                    "quantity": r.quantity, "unit": r.unit})
    return out
