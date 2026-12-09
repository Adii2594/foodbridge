import json
from typing import Literal, Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session
from .config import FOSCOS_URL
from .db import get_db, utcnow
from .models import Document, User, Verification
from .security import require_role
from .services.notify import audit, notify, notify_admins
from .services.profiles import get_profile, is_business_donor, latest_documents, user_summary

router = APIRouter()

NEEDED_DOC = {"donor_fssai": "fssai_certificate", "ngo_registration": "ngo_registration_certificate"}
OPTIONAL_DOCS = {"donor_fssai": (), "ngo_registration": ("cert_12a", "cert_80g", "rep_id")}


class ReviewIn(BaseModel):
    decision: Literal["approve", "reject", "needs_info"]
    notes: str = ""
    documentReviewed: bool = False
    foscosChecked: bool = False


@router.post("/verification/submit")
def submit(db: Session = Depends(get_db), user: User = Depends(require_role("donor", "ngo"))):
    profile = get_profile(db, user)
    if user.role == "donor" and not is_business_donor(profile):
        raise HTTPException(400, "Verification isn't required for your donor type")
    if user.verification_status in ("pending", "approved"):
        raise HTTPException(409, f"Your verification is already {user.verification_status}")

    kind = "donor_fssai" if user.role == "donor" else "ngo_registration"
    number = profile.fssai_number if user.role == "donor" else profile.registration_number
    if not number:
        raise HTTPException(422, "Add your registration number first")
    docs = {d["docType"]: d for d in latest_documents(db, user.id)}
    if NEEDED_DOC[kind] not in docs:
        raise HTTPException(422, "Upload your registration certificate before submitting for verification")

    wanted = (NEEDED_DOC[kind],) + OPTIONAL_DOCS[kind]
    snapshot = {"number": number, "documentIds": {t: docs[t]["id"] for t in wanted if t in docs}}
    record = Verification(user_id=user.id, kind=kind, status="pending", submitted_data=json.dumps(snapshot))
    user.verification_status = "pending"
    user.verified = False
    db.add(record)
    db.flush()
    notify_admins(db, "Verification submitted", f"{user.organization or user.name} submitted documents for review.", "/admin/donor-verification" if user.role == "donor" else "/admin/ngo-verification")
    audit(db, user, "verification.submitted", "verification", record.id, kind=kind)
    db.commit()
    return record.to_dict()


@router.get("/verification/me")
def my_history(db: Session = Depends(get_db), user: User = Depends(require_role("donor", "ngo"))):
    rows = db.scalars(select(Verification).where(Verification.user_id == user.id).order_by(Verification.id.desc()))
    return [r.to_dict() for r in rows]


def item(db, record):
    user = db.get(User, record.user_id)
    profile = get_profile(db, user)
    ids = list(record.to_dict()["submittedData"].get("documentIds", {}).values())
    docs = [d.to_dict() for d in db.scalars(select(Document).where(Document.id.in_(ids)))] if ids else []
    history = db.scalars(select(Verification).where(Verification.user_id == user.id).order_by(Verification.id.desc())).all()
    return {**record.to_dict(), "user": user_summary(user), "profile": profile.to_dict() if profile else None,
            "documents": docs, "history": [h.to_dict() for h in history], "foscosUrl": FOSCOS_URL}


@router.get("/admin/verifications")
def list_verifications(kind: Optional[str] = None, status: Optional[str] = None,
                       db: Session = Depends(get_db), _=Depends(require_role("admin"))):
    q = select(Verification).order_by(Verification.id.desc())
    if kind:
        q = q.where(Verification.kind == kind)
    if status:
        q = q.where(Verification.status == status)
    return [item(db, r) for r in db.scalars(q)]


@router.patch("/admin/verifications/{verification_id}")
def review(verification_id: int, body: ReviewIn, db: Session = Depends(get_db), admin: User = Depends(require_role("admin"))):
    record = db.get(Verification, verification_id)
    if not record:
        raise HTTPException(404, "Verification not found")
    if record.status != "pending":
        raise HTTPException(409, "This submission has already been reviewed")
    if body.decision == "approve":
        if not body.documentReviewed:
            raise HTTPException(422, "Confirm that you reviewed the uploaded documents before approving.")
    elif len(body.notes.strip()) < 5:
        raise HTTPException(422, "Add a short note explaining your decision.")

    record.status = {"approve": "approved", "reject": "rejected", "needs_info": "needs_info"}[body.decision]
    record.document_reviewed, record.foscos_checked = body.documentReviewed, body.foscosChecked
    record.reviewer_id, record.review_notes, record.reviewed_at = admin.id, body.notes.strip() or None, utcnow()
    user = db.get(User, record.user_id)
    user.verification_status = record.status
    user.verified = record.status == "approved"
    notify(db, user.id, f"Verification {record.status.replace('_', ' ')}", record.review_notes or "Your documents were approved.", f"/{user.role}/profile")
    audit(db, admin, f"verification.{record.status}", "verification", record.id, user_id=user.id, foscos_checked=body.foscosChecked)
    db.commit()
    return item(db, record)


# --- kept from the earlier version so existing clients keep working ---
@router.get("/admin/ngos")
def pending_ngos(db: Session = Depends(get_db), _=Depends(require_role("admin"))):
    return [u.to_dict() for u in db.scalars(select(User).where(User.role == "ngo", User.verified.is_(False)))]


@router.patch("/admin/ngos/{ngo_id}/verify")
def verify_ngo(ngo_id: int, db: Session = Depends(get_db), admin: User = Depends(require_role("admin"))):
    ngo = db.get(User, ngo_id)
    if not ngo or ngo.role != "ngo":
        raise HTTPException(404, "NGO not found")
    ngo.verified, ngo.verification_status = True, "approved"
    rec = Verification(user_id=ngo.id, kind="ngo_registration", status="approved", reviewer_id=admin.id, reviewed_at=utcnow(),
                       review_notes="Approved through the legacy approval endpoint (documents not reviewed in-app)")
    db.add(rec)
    audit(db, admin, "verification.approved", "user", ngo.id, via="legacy_endpoint")
    db.commit()
    return {"ok": True}
