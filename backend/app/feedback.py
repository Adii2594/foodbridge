from typing import Annotated, Literal
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session
from .db import get_db
from .models import Donation, FoodRequest, NgoFeedback, User
from .security import current_user, require_role, verified_ngo
from .services.notify import audit, notify, notify_admins

router = APIRouter()
Rating = Annotated[int, Field(ge=1, le=5)]


class FeedbackIn(BaseModel):
    foodCondition: Rating
    packagingQuality: Rating
    quantityAccuracy: Rating
    donorCommunication: Rating
    handoverExperience: Rating
    overall: Rating
    comments: str = ""
    reportConcern: bool = False
    concernDetails: str = ""


class ComplaintReviewIn(BaseModel):
    status: Literal["reviewed", "action_taken", "dismissed"]
    note: str = Field(min_length=5)


def feedback_dict(db, f, viewer):
    data = f.to_dict()
    d, ngo = db.get(Donation, f.donation_id), db.get(User, f.ngo_id)
    data["foodType"] = d.food_type if d else None
    data["donorName"] = d.donor_name if d else None
    data["ngoName"] = (ngo.organization or ngo.name) if ngo else None
    if viewer.role == "donor":  # donors see ratings and comments, not the internal complaint handling
        for k in ("adminNote", "concernDetails"):
            data.pop(k, None)
    return data


@router.post("/requests/{request_id}/feedback")
def give_feedback(request_id: int, body: FeedbackIn, db: Session = Depends(get_db), user: User = Depends(verified_ngo)):
    r = db.get(FoodRequest, request_id)
    if not r or r.ngo_id != user.id:
        raise HTTPException(404, "Request not found")
    if r.status != "completed":
        raise HTTPException(409, "Feedback can be given once the handover is completed")
    if db.scalar(select(NgoFeedback.id).where(NgoFeedback.request_id == r.id)):
        raise HTTPException(409, "You have already given feedback for this handover")
    if body.reportConcern and len(body.concernDetails.strip()) < 10:
        raise HTTPException(422, "Describe the food-quality concern (at least 10 characters).")
    f = NgoFeedback(request_id=r.id, donation_id=r.donation_id, donor_id=r.donor_id, ngo_id=user.id,
                    food_condition=body.foodCondition, packaging_quality=body.packagingQuality, quantity_accuracy=body.quantityAccuracy,
                    donor_communication=body.donorCommunication, handover_experience=body.handoverExperience, overall=body.overall,
                    comments=body.comments.strip() or None, concern_details=body.concernDetails.strip() or None,
                    complaint_status="open" if body.reportConcern else "none")
    db.add(f)
    db.flush()
    if body.reportConcern:
        notify_admins(db, "Food-quality concern reported", f"{r.ngo_name} reported a concern about “{r.food_type}”.", "/admin/feedback")
    notify(db, r.donor_id, "New feedback received", f"{r.ngo_name} rated the handover of “{r.food_type}”.", "/donor")
    audit(db, user, "feedback.created", "feedback", f.id, complaint=body.reportConcern)
    db.commit()
    return feedback_dict(db, f, user)


@router.get("/feedback")
def list_feedback(complaints: bool = False, db: Session = Depends(get_db), user: User = Depends(current_user)):
    q = select(NgoFeedback).order_by(NgoFeedback.id.desc())
    if user.role == "donor":
        q = q.where(NgoFeedback.donor_id == user.id)
    elif user.role == "ngo":
        q = q.where(NgoFeedback.ngo_id == user.id)
    if complaints:
        q = q.where(NgoFeedback.complaint_status != "none")
    return [feedback_dict(db, f, user) for f in db.scalars(q)]


@router.patch("/admin/feedback/{feedback_id}")
def review_complaint(feedback_id: int, body: ComplaintReviewIn, db: Session = Depends(get_db), admin: User = Depends(require_role("admin"))):
    f = db.get(NgoFeedback, feedback_id)
    if not f or f.complaint_status == "none":
        raise HTTPException(404, "Complaint not found")
    f.complaint_status, f.admin_note = body.status, body.note.strip()
    notify(db, f.ngo_id, "Your concern was reviewed", body.note.strip(), "/ngo/handovers")
    audit(db, admin, f"complaint.{body.status}", "feedback", f.id)
    db.commit()
    return feedback_dict(db, f, admin)
