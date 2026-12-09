"""Create (or promote) an admin account.

    python create_admin.py admin@example.com "Admin Name"

You'll be asked for a password. If the email already exists, that account becomes an admin
and its password is replaced.
"""
import getpass
import sys

from sqlalchemy import select

from app.db import Base, SessionLocal, engine
from app.migrate import ensure_columns
from app.models import User
from app.auth import check_password_rules
from app.security import hash_pw

if len(sys.argv) < 3:
    sys.exit(__doc__)
email, name = sys.argv[1].lower(), sys.argv[2]
password = getpass.getpass("Password (8+ characters, with a letter and a number): ")
check_password_rules(password)

Base.metadata.create_all(engine)
ensure_columns(engine, Base)
with SessionLocal() as db:
    user = db.scalar(select(User).where(User.email == email))
    if user:
        user.role, user.verified, user.password_hash = "admin", True, hash_pw(password)
    else:
        db.add(User(name=name, email=email, password_hash=hash_pw(password), role="admin", verified=True))
    db.commit()
print(f"Admin account ready: {email}")
