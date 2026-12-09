import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from . import admin, auth, contact, dashboard, donations, feedback, files, notifications, requests, verification
from .db import Base, engine
from .migrate import ensure_columns, fix_legacy_data


@asynccontextmanager
async def lifespan(_):
    Base.metadata.create_all(engine)   # creates any missing tables
    ensure_columns(engine, Base)       # adds new columns to existing tables; nothing is dropped
    fix_legacy_data(engine)            # maps old status names / verification state
    yield


app = FastAPI(title="FoodBridge API", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:5173").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)
for module in (auth, files, verification, donations, requests, feedback, notifications, contact, dashboard, admin):
    app.include_router(module.router)


@app.get("/health")
def health():
    return {"ok": True}
