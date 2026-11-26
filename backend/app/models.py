from datetime import datetime
from typing import Optional
from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, String, Text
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

    def to_dict(self):
        return {"id": self.id, "name": self.name, "email": self.email, "role": self.role,
                "organization": self.organization, "phone": self.phone, "address": self.address,
                "registrationNo": self.registration_no, "verified": self.verified}


class Donation(Base):
    __tablename__ = "donations"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    donor_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    donor_name: Mapped[str] = mapped_column(String(200))
    food_type: Mapped[str] = mapped_column(String(200))
    description: Mapped[str] = mapped_column(Text, default="")
    quantity: Mapped[float] = mapped_column(Float)
    remaining: Mapped[float] = mapped_column(Float)
    unit: Mapped[str] = mapped_column(String(20))
    expires_at: Mapped[datetime] = mapped_column(DateTime, index=True)
    pickup_address: Mapped[str] = mapped_column(String(300))
    # available | claimed | completed | expired | cancelled
    status: Mapped[str] = mapped_column(String(20), default="available", index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)

    def to_dict(self):
        return {"id": self.id, "donorName": self.donor_name, "foodType": self.food_type,
                "description": self.description, "quantity": self.quantity, "remaining": self.remaining,
                "unit": self.unit, "expiresAt": iso(self.expires_at), "pickupAddress": self.pickup_address,
                "status": self.status, "createdAt": iso(self.created_at)}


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
    # pending | accepted | rejected | picked_up | completed
    status: Mapped[str] = mapped_column(String(20), default="pending")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)

    def to_dict(self):
        return {"id": self.id, "donationId": self.donation_id, "ngoName": self.ngo_name,
                "foodType": self.food_type, "unit": self.unit, "quantity": self.quantity,
                "message": self.message, "status": self.status, "createdAt": iso(self.created_at)}
