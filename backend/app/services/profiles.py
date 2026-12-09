from sqlalchemy import select
from ..config import BUSINESS_DONOR_TYPES
from ..models import Document, DonorProfile, NgoProfile
from .scoring import reliability


def get_profile(db, user):
    """Returns the role profile, creating an empty one for accounts that pre-date profiles."""
    if user.role == "donor":
        p = db.get(DonorProfile, user.id)
        if not p:
            p = DonorProfile(user_id=user.id, donor_type="other", business_name=user.organization)
            db.add(p)
            db.flush()
        return p
    if user.role == "ngo":
        p = db.get(NgoProfile, user.id)
        if not p:
            p = NgoProfile(user_id=user.id, org_name=user.organization, registration_number=user.registration_no)
            db.add(p)
            db.flush()
        return p
    return None


def is_business_donor(profile):
    return bool(profile) and profile.donor_type in BUSINESS_DONOR_TYPES


def latest_documents(db, user_id):
    docs = db.scalars(select(Document).where(Document.owner_id == user_id).order_by(Document.id.desc())).all()
    seen = {}
    for d in docs:
        seen.setdefault(d.doc_type, d)
    return [d.to_dict() for d in seen.values()]


def user_summary(user):
    return {"id": user.id, "name": user.name, "email": user.email, "role": user.role,
            "organization": user.organization, "phone": user.phone, "verificationStatus": user.verification_status,
            "accountStatus": user.account_status, "createdAt": user.to_dict()["createdAt"]}


def serialize_me(db, user):
    profile = get_profile(db, user)
    data = user.to_dict()
    data["profile"] = profile.to_dict() if profile else None
    data["documents"] = latest_documents(db, user.id)
    data["needsVerification"] = user.role == "ngo" or (user.role == "donor" and is_business_donor(profile))
    if user.role == "donor":
        data["reliability"] = reliability(db, user)
    return data
