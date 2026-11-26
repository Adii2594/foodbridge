import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from . import auth, dashboard, donations, requests
from .db import Base, engine


@asynccontextmanager
async def lifespan(_):
    Base.metadata.create_all(engine)  # creates tables on first run
    yield


app = FastAPI(title="FoodBridge API", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:5173").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)
for module in (auth, donations, requests, dashboard):
    app.include_router(module.router)


@app.get("/health")
def health():
    return {"ok": True}
