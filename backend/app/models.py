import json
from datetime import datetime
from typing import Optional
from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column
from .db import Base, iso, utcnow


class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    role: Mapped[str] = mapped_column(String(20))  # donor | ngo | admin
    organization: Mapped[Optional[str]] = mapped_column(String(200))
    phone: Mapped[Optional[str]] = mapped_column(String(40))
    address: Mapped[Optional[str]] = mapped_column(String(300))
    registration_no: Mapped[Optional[str]] = mapped_column(String(80))
    verified: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    # added in the multi-role upgrade (server defaults let existing rows migrate in place)
    account_status: Mapped[str] = mapped_column(String(20), default="active", server_default="active")  # active | suspended
    # not_required | not_submitted | pending | approved | rejected | needs_info
    verification_status: Mapped[str] = mapped_column(String(20), default="not_required", server_default="not_required")

    def to_dict(self):
        return {"id": self.id, "name": self.name, "email": self.email, "role": self.role,
                "organization": self.organization, "phone": self.phone, "address": self.address,
                "registrationNo": self.registration_no, "verified": self.verified,
                "accountStatus": self.account_status, "verificationStatus": self.verification_status,
                "createdAt": iso(self.created_at)}


class DonorProfile(Base):
    __tablename__ = "donor_profiles"
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), primary_key=True)
    donor_type: Mapped[str] = mapped_column(String(30), default="other")  # individual|restaurant|hotel|catering|food_shop|other
    business_name: Mapped[Optional[str]] = mapped_column(String(200))
    fssai_number: Mapped[Optional[str]] = mapped_column(String(20))
    business_address: Mapped[Optional[str]] = mapped_column(String(300))
    business_contact: Mapped[Optional[str]] = mapped_column(String(40))
    owner_name: Mapped[Optional[str]] = mapped_column(String(120))
    state: Mapped[Optional[str]] = mapped_column(String(80))
    city: Mapped[Optional[str]] = mapped_column(String(80))
    address: Mapped[Optional[str]] = mapped_column(String(300))
    pin_code: Mapped[Optional[str]] = mapped_column(String(10))
    preferences: Mapped[Optional[str]] = mapped_column(Text)

    def to_dict(self):
        return {"donorType": self.donor_type, "businessName": self.business_name, "fssaiNumber": self.fssai_number,
                "businessAddress": self.business_address, "businessContact": self.business_contact,
                "ownerName": self.owner_name, "state": self.state, "city": self.city, "address": self.address,
                "pinCode": self.pin_code, "preferences": self.preferences}


class NgoProfile(Base):
    __tablename__ = "ngo_profiles"
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), primary_key=True)
    org_name: Mapped[Optional[str]] = mapped_column(String(200))
    registration_number: Mapped[Optional[str]] = mapped_column(String(80))
    org_type: Mapped[Optional[str]] = mapped_column(String(60))
    contact_number: Mapped[Optional[str]] = mapped_column(String(40))
    rep_name: Mapped[Optional[str]] = mapped_column(String(120))
    rep_designation: Mapped[Optional[str]] = mapped_column(String(80))
    rep_mobile: Mapped[Optional[str]] = mapped_column(String(40))
    state: Mapped[Optional[str]] = mapped_column(String(80))
    city: Mapped[Optional[str]] = mapped_column(String(80))
    address: Mapped[Optional[str]] = mapped_column(String(300))
    pin_code: Mapped[Optional[str]] = mapped_column(String(10))
    description: Mapped[Optional[str]] = mapped_column(Text)
    areas_served: Mapped[Optional[str]] = mapped_column(Text)
    capacity: Mapped[Optional[str]] = mapped_column(String(80))

    def to_dict(self):
        return {"orgName": self.org_name, "registrationNumber": self.registration_number, "orgType": self.org_type,
                "contactNumber": self.contact_number, "repName": self.rep_name, "repDesignation": self.rep_designation,
                "repMobile": self.rep_mobile, "state": self.state, "city": self.city, "address": self.address,
                "pinCode": self.pin_code, "description": self.description, "areasServed": self.areas_served,
                "capacity": self.capacity}


class Document(Base):
    """Uploaded certificates and images. Files live on disk; access is checked per request."""
    __tablename__ = "documents"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    doc_type: Mapped[str] = mapped_column(String(40))
    original_name: Mapped[str] = mapped_column(String(255))
    stored_name: Mapped[str] = mapped_column(String(100))
    mime: Mapped[str] = mapped_column(String(60))
    size: Mapped[int] = mapped_column(Integer)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)

    def to_dict(self):
        return {"id": self.id, "docType": self.doc_type, "name": self.original_name, "mime": self.mime,
                "size": self.size, "createdAt": iso(self.created_at)}


class Verification(Base):
    """One row per verification submission; the decision is recorded on the same row, so the table is the history."""
    __tablename__ = "verifications"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    kind: Mapped[str] = mapped_column(String(30))  # donor_fssai | ngo_registration
    status: Mapped[str] = mapped_column(String(20), default="pending")  # pending|approved|rejected|needs_info
    submitted_data: Mapped[str] = mapped_column(Text, default="{}")  # JSON snapshot of numbers + document ids
    document_reviewed: Mapped[bool] = mapped_column(Boolean, default=False)
    foscos_checked: Mapped[bool] = mapped_column(Boolean, default=False)
    reviewer_id: Mapped[Optional[int]] = mapped_column(ForeignKey("users.id"))
    review_notes: Mapped[Optional[str]] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    reviewed_at: Mapped[Optional[datetime]] = mapped_column(DateTime)

    def to_dict(self):
        return {"id": self.id, "userId": self.user_id, "kind": self.kind, "status": self.status,
                "submittedData": json.loads(self.submitted_data or "{}"), "documentReviewed": self.document_reviewed,
                "foscosChecked": self.foscos_checked, "reviewNotes": self.review_notes,
                "createdAt": iso(self.created_at), "reviewedAt": iso(self.reviewed_at)}


class Donation(Base):
    __tablename__ = "donations"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    donor_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    donor_name: Mapped[str] = mapped_column(String(200))
    food_type: Mapped[str] = mapped_column(String(200))  # the food's name
    description: Mapped[str] = mapped_column(Text, default="")
    quantity: Mapped[float] = mapped_column(Float)
    remaining: Mapped[float] = mapped_column(Float)
    unit: Mapped[str] = mapped_column(String(20))
    expires_at: Mapped[datetime] = mapped_column(DateTime, index=True)  # use-by / last consumption time
    pickup_address: Mapped[str] = mapped_column(String(300))
    # draft|submitted|pending_review|needs_info|on_hold|approved|rejected|available|requested|accepted|
    # ready_for_pickup|collected|completed|cancelled|expired
    status: Mapped[str] = mapped_column(String(20), default="available", index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    # added in the multi-role upgrade (all nullable so existing rows keep working)
    food_category: Mapped[Optional[str]] = mapped_column(String(40))
    meals_count: Mapped[Optional[int]] = mapped_column(Integer)
    diet_type: Mapped[Optional[str]] = mapped_column(String(10))  # veg | non_veg
    prepared_at: Mapped[Optional[datetime]] = mapped_column(DateTime)
    allergens: Mapped[Optional[str]] = mapped_column(Text)
    packaging: Mapped[Optional[str]] = mapped_column(String(30))
    storage_method: Mapped[Optional[str]] = mapped_column(String(20))
    storage_temp_c: Mapped[Optional[float]] = mapped_column(Float)
    transport_info: Mapped[Optional[str]] = mapped_column(Text)
    handling_info: Mapped[Optional[str]] = mapped_column(Text)
    image_doc_id: Mapped[Optional[int]] = mapped_column(Integer)  # soft reference to documents.id
    submitted_at: Mapped[Optional[datetime]] = mapped_column(DateTime)
    review_note: Mapped[Optional[str]] = mapped_column(Text)  # latest admin note shown to the donor

    def to_dict(self):
        return {"id": self.id, "donorId": self.donor_id, "donorName": self.donor_name, "foodType": self.food_type,
                "foodCategory": self.food_category, "description": self.description, "quantity": self.quantity,
                "unit": self.unit, "mealsCount": self.meals_count, "dietType": self.diet_type,
                "preparedAt": iso(self.prepared_at), "expiresAt": iso(self.expires_at), "allergens": self.allergens,
                "packaging": self.packaging, "storageMethod": self.storage_method, "storageTempC": self.storage_temp_c,
                "transportInfo": self.transport_info, "handlingInfo": self.handling_info,
                "pickupAddress": self.pickup_address, "imageId": self.image_doc_id, "status": self.status,
                "reviewNote": self.review_note, "submittedAt": iso(self.submitted_at), "createdAt": iso(self.created_at)}


class FoodQualityReview(Base):
    """Stage 2: the admin's screening decision. It is a screening record, not a safety certificate."""
    __tablename__ = "food_quality_reviews"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    donation_id: Mapped[int] = mapped_column(ForeignKey("donations.id"), index=True)
    reviewer_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    decision: Mapped[str] = mapped_column(String(20))  # approved | rejected | needs_info | on_hold
    checklist: Mapped[str] = mapped_column(Text, default="{}")
    notes: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)

    def to_dict(self):
        return {"id": self.id, "donationId": self.donation_id, "decision": self.decision,
                "checklist": json.loads(self.checklist or "{}"), "notes": self.notes, "createdAt": iso(self.created_at)}


class FoodRequest(Base):
    __tablename__ = "requests"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    donation_id: Mapped[int] = mapped_column(ForeignKey("donations.id"), index=True)
    donor_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    ngo_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    ngo_name: Mapped[str] = mapped_column(String(200))
    food_type: Mapped[str] = mapped_column(String(200))
    unit: Mapped[str] = mapped_column(String(20))
    quantity: Mapped[float] = mapped_column(Float)
    message: Mapped[str] = mapped_column(Text, default="")
    # pending | accepted | ready_for_pickup | collected | completed | rejected | cancelled
    status: Mapped[str] = mapped_column(String(20), default="pending")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)

    def to_dict(self):
        return {"id": self.id, "donationId": self.donation_id, "ngoId": self.ngo_id, "donorId": self.donor_id,
                "ngoName": self.ngo_name, "foodType": self.food_type, "unit": self.unit, "quantity": self.quantity,
                "message": self.message, "status": self.status, "createdAt": iso(self.created_at)}


class Handover(Base):
    """Stage 3: the NGO's inspection at pickup, plus the handover outcome."""
    __tablename__ = "food_handovers"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    request_id: Mapped[int] = mapped_column(ForeignKey("requests.id"), unique=True)
    donation_id: Mapped[int] = mapped_column(ForeignKey("donations.id"), index=True)
    donor_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    ngo_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    packaging_condition: Mapped[str] = mapped_column(String(20))
    appearance_condition: Mapped[str] = mapped_column(String(20))
    label_info_present: Mapped[bool] = mapped_column(Boolean)
    storage_transport_condition: Mapped[str] = mapped_column(String(20))
    decision: Mapped[str] = mapped_column(String(20))  # accepted | rejected
    rejection_reason: Mapped[Optional[str]] = mapped_column(Text)
    remarks: Mapped[Optional[str]] = mapped_column(Text)
    pickup_at: Mapped[datetime] = mapped_column(DateTime)
    status: Mapped[str] = mapped_column(String(20))  # collected | rejected | completed
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime)

    def to_dict(self):
        return {"id": self.id, "requestId": self.request_id, "donationId": self.donation_id,
                "packagingCondition": self.packaging_condition, "appearanceCondition": self.appearance_condition,
                "labelInfoPresent": self.label_info_present, "storageTransportCondition": self.storage_transport_condition,
                "decision": self.decision, "rejectionReason": self.rejection_reason, "remarks": self.remarks,
                "pickupAt": iso(self.pickup_at), "status": self.status, "createdAt": iso(self.created_at),
                "completedAt": iso(self.completed_at)}


class NgoFeedback(Base):
    __tablename__ = "ngo_feedback"
    __table_args__ = (UniqueConstraint("request_id"),)
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    request_id: Mapped[int] = mapped_column(ForeignKey("requests.id"))
    donation_id: Mapped[int] = mapped_column(ForeignKey("donations.id"))
    donor_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    ngo_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    food_condition: Mapped[int] = mapped_column(Integer)
    packaging_quality: Mapped[int] = mapped_column(Integer)
    quantity_accuracy: Mapped[int] = mapped_column(Integer)
    donor_communication: Mapped[int] = mapped_column(Integer)
    handover_experience: Mapped[int] = mapped_column(Integer)
    overall: Mapped[int] = mapped_column(Integer)
    comments: Mapped[Optional[str]] = mapped_column(Text)
    concern_details: Mapped[Optional[str]] = mapped_column(Text)
    complaint_status: Mapped[str] = mapped_column(String(20), default="none")  # none|open|reviewed|action_taken|dismissed
    admin_note: Mapped[Optional[str]] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)

    def to_dict(self):
        return {"id": self.id, "requestId": self.request_id, "donationId": self.donation_id,
                "foodCondition": self.food_condition, "packagingQuality": self.packaging_quality,
                "quantityAccuracy": self.quantity_accuracy, "donorCommunication": self.donor_communication,
                "handoverExperience": self.handover_experience, "overall": self.overall, "comments": self.comments,
                "concernDetails": self.concern_details, "complaintStatus": self.complaint_status,
                "adminNote": self.admin_note, "createdAt": iso(self.created_at)}


class Notification(Base):
    __tablename__ = "notifications"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    title: Mapped[str] = mapped_column(String(200))
    body: Mapped[str] = mapped_column(Text, default="")
    link: Mapped[Optional[str]] = mapped_column(String(200))
    is_read: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)

    def to_dict(self):
        return {"id": self.id, "title": self.title, "body": self.body, "link": self.link,
                "read": self.is_read, "createdAt": iso(self.created_at)}


class AuditLog(Base):
    __tablename__ = "audit_logs"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    actor_id: Mapped[Optional[int]] = mapped_column(ForeignKey("users.id"))
    action: Mapped[str] = mapped_column(String(60), index=True)
    entity_type: Mapped[str] = mapped_column(String(40))
    entity_id: Mapped[Optional[int]] = mapped_column(Integer)
    details: Mapped[str] = mapped_column(Text, default="{}")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)

    def to_dict(self):
        return {"id": self.id, "actorId": self.actor_id, "action": self.action, "entityType": self.entity_type,
                "entityId": self.entity_id, "details": json.loads(self.details or "{}"), "createdAt": iso(self.created_at)}


class ContactMessage(Base):
    __tablename__ = "contact_messages"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    email: Mapped[str] = mapped_column(String(255))
    subject: Mapped[str] = mapped_column(String(200))
    message: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)

    def to_dict(self):
        return {"id": self.id, "name": self.name, "email": self.email, "subject": self.subject,
                "message": self.message, "createdAt": iso(self.created_at)}
