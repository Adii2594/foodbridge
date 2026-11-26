from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session
from .db import get_db
from .models import Donation, FoodRequest, User
from .security import current_user

router = APIRouter()


@router.get("/dashboard")
def dashboard(db: Session = Depends(get_db), user: User = Depends(current_user)):
    if user.role == "donor":
        history = db.scalars(select(Donation).where(Donation.donor_id == user.id)
                             .order_by(Donation.created_at.desc())).all()
        done = db.scalars(select(FoodRequest).where(FoodRequest.donor_id == user.id,
                                                    FoodRequest.status == "completed")).all()
    else:
        history = db.scalars(select(FoodRequest).where(FoodRequest.ngo_id == user.id)
                             .order_by(FoodRequest.created_at.desc())).all()
        done = [r for r in history if r.status == "completed"]
    return {"stats": {"total": len(history), "completedHandovers": len(done),
                      "quantityDelivered": sum(r.quantity for r in done)},
            "history": [h.to_dict() for h in history]}
