from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, update
from sqlalchemy.orm import Session
from .db import get_db
from .models import Notification
from .security import current_user

router = APIRouter()


@router.get("/notifications")
def list_notifications(db: Session = Depends(get_db), user=Depends(current_user)):
    rows = db.scalars(select(Notification).where(Notification.user_id == user.id).order_by(Notification.id.desc()).limit(50)).all()
    return {"items": [n.to_dict() for n in rows], "unread": sum(1 for n in rows if not n.is_read)}


@router.post("/notifications/read-all")
def read_all(db: Session = Depends(get_db), user=Depends(current_user)):
    db.execute(update(Notification).where(Notification.user_id == user.id, Notification.is_read.is_(False)).values(is_read=True))
    db.commit()
    return {"ok": True}


@router.patch("/notifications/{notification_id}/read")
def read_one(notification_id: int, db: Session = Depends(get_db), user=Depends(current_user)):
    n = db.get(Notification, notification_id)
    if not n or n.user_id != user.id:
        raise HTTPException(404, "Notification not found")
    n.is_read = True
    db.commit()
    return n.to_dict()
