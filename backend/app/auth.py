import os
import re
from typing import Literal, Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, EmailStr
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from .config import BUSINESS_DONOR_TYPES
from .db import get_db
from .models import DonorProfile, NgoProfile, User
from .security import check_pw, current_user, hash_pw, make_token
from .services.notify import audit
from .services.profiles import get_profile, serialize_me

router = APIRouter()


class RegisterIn(BaseModel):
    role: Literal["donor", "ngo"]
    name: str                       # donor's full name, or the NGO representative's full name
    email: EmailStr                 # login email (the official email for an NGO)
    password: str
    state: Optional[str] = None
    city: Optional[str] = None
    address: Optional[str] = None
    pinCode: Optional[str] = None
    mobile: Optional[str] = None    # donor mobile
    # donor
    donorType: Optional[Literal["individual", "restaurant", "hotel", "catering", "food_shop", "other"]] = None
    businessName: Optional[str] = None
    fssaiNumber: Optional[str] = None
    businessAddress: Optional[str] = None
    businessContact: Optional[str] = None
    ownerName: Optional[str] = None
    preferences: Optional[str] = None
    # NGO
    orgName: Optional[str] = None
    registrationNumber: Optional[str] = None
    orgType: Optional[str] = None
    contactNumber: Optional[str] = None
    repDesignation: Optional[str] = None
    repMobile: Optional[str] = None
    description: Optional[str] = None
    areasServed: Optional[str] = None
    capacity: Optional[str] = None


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class ProfileIn(BaseModel):
    mobile: Optional[str] = None
    businessName: Optional[str] = None
    businessAddress: Optional[str] = None
    businessContact: Optional[str] = None
    ownerName: Optional[str] = None
    preferences: Optional[str] = None
    contactNumber: Optional[str] = None
    repName: Optional[str] = None
    repDesignation: Optional[str] = None
    repMobile: Optional[str] = None
    description: Optional[str] = None
    areasServed: Optional[str] = None
    capacity: Optional[str] = None
    state: Optional[str] = None
    city: Optional[str] = None
    address: Optional[str] = None
    pinCode: Optional[str] = None


class PasswordIn(BaseModel):
    currentPassword: str
    newPassword: str


def need(value, label, min_len=1):
    value = (value or "").strip()
    if len(value) < min_len:
        raise HTTPException(422, f"{label} is required." if min_len == 1 else f"{label} must be at least {min_len} characters.")
    return value


def phone(value, label):
    value = re.sub(r"[\s-]", "", value or "")
    if not re.fullmatch(r"\+?\d{10,13}", value):
        raise HTTPException(422, f"{label} must be a valid number with 10 to 13 digits.")
    return value


def pin(value):
    value = (value or "").strip()
    if not re.fullmatch(r"\d{6}", value):
        raise HTTPException(422, "PIN code must be 6 digits.")
    return value


def check_password_rules(password):
    if len(password) < 8 or not re.search(r"[A-Za-z]", password) or not re.search(r"\d", password):
        raise HTTPException(422, "Password must be at least 8 characters and include a letter and a number.")


def full_address(address, city, state, pin_code):
    return f"{address}, {city}, {state} {pin_code}"


@router.post("/auth/register")
def register(body: RegisterIn, db: Session = Depends(get_db)):
    email = body.email.lower()
    check_password_rules(body.password)
    name = need(body.name, "Full name", 2)

    if email == os.getenv("ADMIN_EMAIL", "").lower():  # bootstrap admin; `python create_admin.py` is the cleaner way
        user = User(name=name, email=email, password_hash=hash_pw(body.password), role="admin", verified=True)
        profile = None
    else:
        state, city = need(body.state, "State"), need(body.city, "City")
        address, pin_code = need(body.address, "Full address", 5), pin(body.pinCode)
        if body.role == "donor":
            dtype = body.donorType or None
            if not dtype:
                raise HTTPException(422, "Choose a donor type.")
            business = dtype in BUSINESS_DONOR_TYPES
            mobile = phone(body.mobile, "Mobile number")
            fssai = re.sub(r"\s", "", body.fssaiNumber or "")
            if business:
                need(body.businessName, "Business name", 2)
                need(body.businessAddress, "Business address", 5)
                phone(body.businessContact, "Business contact number")
                if not re.fullmatch(r"\d{14}", fssai):
                    raise HTTPException(422, "FSSAI licence / registration number must be 14 digits.")
            elif fssai and not re.fullmatch(r"\d{14}", fssai):
                raise HTTPException(422, "FSSAI number must be 14 digits (or leave it blank).")
            user = User(name=name, email=email, password_hash=hash_pw(body.password), role="donor",
                        organization=(body.businessName or "").strip() or None, phone=mobile,
                        address=full_address(address, city, state, pin_code), registration_no=fssai or None,
                        verified=not business, verification_status="not_submitted" if business else "not_required")
            profile = DonorProfile(donor_type=dtype, business_name=(body.businessName or "").strip() or None,
                                   fssai_number=fssai or None, business_address=(body.businessAddress or "").strip() or None,
                                   business_contact=phone(body.businessContact, "Business contact number") if (body.businessContact or "").strip() else None,
                                   owner_name=(body.ownerName or "").strip() or None, state=state, city=city, address=address,
                                   pin_code=pin_code, preferences=(body.preferences or "").strip() or None)
        else:
            org = need(body.orgName, "NGO name", 2)
            reg = need(body.registrationNumber, "NGO registration number", 3)
            org_type = need(body.orgType, "Organization type")
            contact = phone(body.contactNumber, "Contact number")
            designation = need(body.repDesignation, "Representative designation")
            rep_mobile = phone(body.repMobile, "Representative mobile number")
            user = User(name=name, email=email, password_hash=hash_pw(body.password), role="ngo", organization=org,
                        phone=contact, address=full_address(address, city, state, pin_code), registration_no=reg,
                        verified=False, verification_status="not_submitted")
            profile = NgoProfile(org_name=org, registration_number=reg, org_type=org_type, contact_number=contact,
                                 rep_name=name, rep_designation=designation, rep_mobile=rep_mobile, state=state, city=city,
                                 address=address, pin_code=pin_code, description=(body.description or "").strip() or None,
                                 areas_served=(body.areasServed or "").strip() or None, capacity=(body.capacity or "").strip() or None)

    db.add(user)
    try:
        db.flush()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "An account with this email already exists")
    if profile:
        profile.user_id = user.id
        db.add(profile)
    audit(db, user, "user.registered", "user", user.id, role=user.role)
    db.commit()
    return {"token": make_token(user.id), "user": serialize_me(db, user)}


@router.post("/auth/login")
def login(body: LoginIn, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == body.email.lower()))
    if not user or not check_pw(body.password, user.password_hash):
        raise HTTPException(401, "Email or password is incorrect")
    if user.account_status == "suspended":
        raise HTTPException(403, "Your account is suspended. Contact the FoodBridge administrator.")
    return {"token": make_token(user.id), "user": serialize_me(db, user)}


@router.get("/auth/me")
def me(db: Session = Depends(get_db), user: User = Depends(current_user)):
    data = serialize_me(db, user)
    db.commit()  # persists an auto-created profile for older accounts
    return data


@router.patch("/auth/profile")
def update_profile(body: ProfileIn, db: Session = Depends(get_db), user: User = Depends(current_user)):
    profile = get_profile(db, user)
    if profile is None:
        raise HTTPException(400, "Admins have no editable profile")
    data = body.model_dump(exclude_unset=True)
    donor_map = {"businessName": "business_name", "businessAddress": "business_address", "businessContact": "business_contact",
                 "ownerName": "owner_name", "preferences": "preferences", "state": "state", "city": "city", "address": "address", "pinCode": "pin_code"}
    ngo_map = {"contactNumber": "contact_number", "repName": "rep_name", "repDesignation": "rep_designation", "repMobile": "rep_mobile",
               "description": "description", "areasServed": "areas_served", "capacity": "capacity", "state": "state", "city": "city",
               "address": "address", "pinCode": "pin_code"}
    fields = donor_map if user.role == "donor" else ngo_map
    for key, value in data.items():
        value = (value or "").strip() or None
        if key == "mobile" and user.role == "donor":
            user.phone = phone(value, "Mobile number")
        elif key in ("contactNumber", "repMobile") and value:
            value = phone(value, "Phone number")
            if key == "contactNumber":
                user.phone = value
            setattr(profile, fields[key], value)
        elif key == "pinCode" and value:
            profile.pin_code = pin(value)
        elif key in fields:
            setattr(profile, fields[key], value)
        if key == "businessName" and value:
            user.organization = value
    audit(db, user, "profile.updated", "user", user.id, fields=list(data.keys()))
    db.commit()
    return serialize_me(db, user)


@router.post("/auth/change-password")
def change_password(body: PasswordIn, db: Session = Depends(get_db), user: User = Depends(current_user)):
    if not check_pw(body.currentPassword, user.password_hash):
        raise HTTPException(403, "Your current password is incorrect")
    check_password_rules(body.newPassword)
    user.password_hash = hash_pw(body.newPassword)
    audit(db, user, "password.changed", "user", user.id)
    db.commit()
    return {"ok": True}
