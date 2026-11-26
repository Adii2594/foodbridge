from datetime import datetime, timezone
from typing import Literal
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select, update
from sqlalchemy.orm import Session
from .db import get_db, utcnow
from .models import Donation, FoodRequest, User
from .security import current_user, require_role

router = APIRouter()


class DonationIn(BaseModel):
    foodType: str = Field(min_length=2)
    description: str = ""
    quantity: float = Field(gt=0)
    unit: Literal["kg", "meals", "packets", "litres"] = "meals"
    expiresAt: datetime
    pickupAddress: str = Field(min_length=3)


def expire_stale(db: Session):
    """Lazy expiry: no scheduler needed for a first version."""
    db.execute(update(Donation)
               .where(Donation.status == "available", Donation.expires_at < utcnow())
               .values(status="expired"))
    db.commit()


@router.post("/donations")
def create_donation(body: DonationIn, db: Session = Depends(get_db), user: User = Depends(require_role("donor"))):
    if body.expiresAt.tzinfo is None:
        raise HTTPException(422, "expiresAt must include a timezone")
    expires = body.expiresAt.astimezone(timezone.utc).replace(tzinfo=None)
    if expires <= utcnow():
        raise HTTPException(422, "Expiry time must be in the future")
    d = Donation(donor_id=user.id, donor_name=user.organization or user.name, food_type=body.foodType,
                 description=body.description, quantity=body.quantity, remaining=body.quantity,
                 unit=body.unit, expires_at=expires, pickup_address=body.pickupAddress)
    db.add(d)
    db.commit()
    return d.to_dict()


@router.get("/donations")
def list_donations(db: Session = Depends(get_db), user: User = Depends(current_user)):
    expire_stale(db)
    if user.role == "donor":
        q = select(Donation).where(Donation.donor_id == user.id)
    else:  # NGOs and admin see what can still be claimed
        q = select(Donation).where(Donation.status == "available", Donation.remaining > 0)
    return [d.to_dict() for d in db.scalars(q.order_by(Donation.expires_at))]


@router.patch("/donations/{donation_id}/cancel")
def cancel_donation(donation_id: int, db: Session = Depends(get_db), user: User = Depends(require_role("donor"))):
    res = db.execute(update(Donation)
                     .where(Donation.id == donation_id, Donation.donor_id == user.id, Donation.status == "available")
                     .values(status="cancelled"))
    if res.rowcount == 0:
        db.rollback()
        raise HTTPException(409, "Only available donations can be cancelled")
    db.execute(update(FoodRequest)
               .where(FoodRequest.donation_id == donation_id, FoodRequest.status == "pending")
               .values(status="rejected"))
    db.commit()
    return {"ok": True}
