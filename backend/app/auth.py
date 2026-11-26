import os
from typing import Literal, Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from .db import get_db
from .models import User
from .security import check_pw, current_user, hash_pw, make_token, require_role

router = APIRouter()


class RegisterIn(BaseModel):
    name: str = Field(min_length=2)
    email: EmailStr
    password: str = Field(min_length=6)
    role: Literal["donor", "ngo"]
    organization: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    registrationNo: Optional[str] = None


class LoginIn(BaseModel):
    email: EmailStr
    password: str


@router.post("/auth/register")
def register(body: RegisterIn, db: Session = Depends(get_db)):
    email = body.email.lower()
    role = "admin" if email == os.getenv("ADMIN_EMAIL", "").lower() else body.role
    user = User(name=body.name, email=email, password_hash=hash_pw(body.password), role=role,
                organization=body.organization, phone=body.phone, address=body.address,
                registration_no=body.registrationNo,
                verified=role != "ngo")  # NGOs wait for admin approval
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "An account with this email already exists")
    return {"token": make_token(user.id), "user": user.to_dict()}


@router.post("/auth/login")
def login(body: LoginIn, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == body.email.lower()))
    if not user or not check_pw(body.password, user.password_hash):
        raise HTTPException(401, "Email or password is incorrect")
    return {"token": make_token(user.id), "user": user.to_dict()}


@router.get("/auth/me")
def me(user: User = Depends(current_user)):
    return user.to_dict()


@router.get("/admin/ngos")
def pending_ngos(db: Session = Depends(get_db), _=Depends(require_role("admin"))):
    rows = db.scalars(select(User).where(User.role == "ngo", User.verified.is_(False)))
    return [u.to_dict() for u in rows]


@router.patch("/admin/ngos/{ngo_id}/verify")
def verify_ngo(ngo_id: int, db: Session = Depends(get_db), _=Depends(require_role("admin"))):
    ngo = db.get(User, ngo_id)
    if not ngo or ngo.role != "ngo":
        raise HTTPException(404, "NGO not found")
    ngo.verified = True
    db.commit()
    return {"ok": True}
