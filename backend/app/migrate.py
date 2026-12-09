"""Upgrades an existing database in place. Nothing is dropped or deleted.

create_all() already creates missing tables; this adds missing columns to tables that
exist (SQLite, PostgreSQL and MySQL all support ADD COLUMN) and normalises legacy values.
For larger schema changes later, move to Alembic.
"""
from sqlalchemy import inspect, text


def ensure_columns(engine, base):
    inspector = inspect(engine)
    with engine.begin() as conn:
        for table in base.metadata.sorted_tables:
            if not inspector.has_table(table.name):
                continue
            existing = {c["name"] for c in inspector.get_columns(table.name)}
            for col in table.columns:
                if col.name in existing:
                    continue
                default = ""
                if col.server_default is not None:
                    default = " DEFAULT '%s'" % str(col.server_default.arg).replace("'", "''")
                ddl = col.type.compile(dialect=engine.dialect)
                conn.execute(text(f"ALTER TABLE {table.name} ADD COLUMN {col.name} {ddl}{default}"))


def fix_legacy_data(engine):
    with engine.begin() as conn:
        # NGOs created before verification existed: approved if already verified, else must submit documents
        conn.execute(text("UPDATE users SET verification_status='approved' WHERE role='ngo' AND verified IS TRUE AND verification_status='not_required'"))
        conn.execute(text("UPDATE users SET verification_status='not_submitted' WHERE role='ngo' AND verified IS NOT TRUE AND verification_status='not_required'"))
        # old status names
        conn.execute(text("UPDATE requests SET status='collected' WHERE status='picked_up'"))
        conn.execute(text("UPDATE donations SET status='accepted' WHERE status='claimed'"))
