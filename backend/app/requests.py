from typing import Literal
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session
from .db import get_db
from .models import Donation, FoodRequest, User
from .security import current_user, require_role

router = APIRouter()


class RequestIn(BaseModel):
    quantity: float = Field(gt=0)
    message: str = ""


class ActionIn(BaseModel):
    action: Literal["accept", "reject", "pickup", "complete"]


# action -> (who may do it, required current status, new status)
TRANSITIONS = {
    "accept": ("donor", "pending", "accepted"),
    "reject": ("donor", "pending", "rejected"),
    "pickup": ("ngo", "accepted", "picked_up"),
    "complete": ("donor", "picked_up", "completed"),
}


@router.post("/donations/{donation_id}/requests")
def create_request(donation_id: int, body: RequestIn, db: Session = Depends(get_db),
                   user: User = Depends(require_role("ngo"))):
    if not user.verified:
        raise HTTPException(403, "Your NGO is awaiting admin verification")
    d = db.get(Donation, donation_id)
    if not d or d.status != "available":
        raise HTTPException(409, "This donation is no longer available")
    if body.quantity > d.remaining:
        raise HTTPException(422, f"Only {d.remaining:g} {d.unit} left")
    r = FoodRequest(donation_id=d.id, donor_id=d.donor_id, ngo_id=user.id,
                    ngo_name=user.organization or user.name, food_type=d.food_type,
                    unit=d.unit, quantity=body.quantity, message=body.message)
    db.add(r)
    db.commit()
    return r.to_dict()


@router.get("/requests")
def list_requests(db: Session = Depends(get_db), user: User = Depends(current_user)):
    col = FoodRequest.donor_id if user.role == "donor" else FoodRequest.ngo_id
    q = select(FoodRequest).where(col == user.id).order_by(FoodRequest.created_at.desc())
    return [r.to_dict() for r in db.scalars(q)]


@router.patch("/requests/{request_id}")
def update_request(request_id: int, body: ActionIn, db: Session = Depends(get_db),
                   user: User = Depends(current_user)):
    who, required, new_status = TRANSITIONS[body.action]
    req = db.get(FoodRequest, request_id)
    if not req:
        raise HTTPException(404, "Request not found")
    owner = req.donor_id if who == "donor" else req.ngo_id
    if user.role != who or owner != user.id:
        raise HTTPException(403, "You can't do this on this request")
    if req.status != required:
        raise HTTPException(409, f"Request is {req.status}, so it can't be updated this way")

    if body.action == "accept":
        # One atomic UPDATE so two accepts can't over-allocate the same food
        res = db.execute(update(Donation)
                         .where(Donation.id == req.donation_id, Donation.status == "available",
                                Donation.remaining >= req.quantity)
                         .values(remaining=Donation.remaining - req.quantity))
        if res.rowcount == 0:
            db.rollback()
            raise HTTPException(409, "Not enough food left to accept this request")
        db.execute(update(Donation)
                   .where(Donation.id == req.donation_id, Donation.remaining <= 0.0001)
                   .values(status="claimed"))

    req.status = new_status
    db.commit()

    if body.action == "complete":
        open_left = db.scalar(select(func.count()).select_from(FoodRequest).where(
            FoodRequest.donation_id == req.donation_id,
            FoodRequest.status.in_(["pending", "accepted", "picked_up"])))
        if not open_left:
            db.execute(update(Donation)
                       .where(Donation.id == req.donation_id, Donation.status == "claimed")
                       .values(status="completed"))
            db.commit()
    return req.to_dict()
