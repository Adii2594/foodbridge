import json
from sqlalchemy import select
from ..models import AuditLog, Notification, User


def notify(db, user_id, title, body="", link=None):
    db.add(Notification(user_id=user_id, title=title, body=body, link=link))


def notify_admins(db, title, body="", link=None):
    for uid in db.scalars(select(User.id).where(User.role == "admin")):
        notify(db, uid, title, body, link)


def audit(db, actor, action, entity_type, entity_id=None, **details):
    db.add(AuditLog(actor_id=actor.id if actor else None, action=action, entity_type=entity_type,
                    entity_id=entity_id, details=json.dumps(details, default=str)))
