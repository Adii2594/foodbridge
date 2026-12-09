from fastapi import APIRouter, Depends
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.orm import Session
from .db import get_db
from .models import ContactMessage
from .services.notify import notify_admins

router = APIRouter()


class ContactIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    subject: str = Field(min_length=3, max_length=200)
    message: str = Field(min_length=10, max_length=3000)


@router.post("/contact")
def send(body: ContactIn, db: Session = Depends(get_db)):
    db.add(ContactMessage(name=body.name.strip(), email=body.email.lower(), subject=body.subject.strip(), message=body.message.strip()))
    notify_admins(db, "New contact message", f"{body.name.strip()}: {body.subject.strip()}", "/admin/reports")
    db.commit()
    return {"ok": True}
