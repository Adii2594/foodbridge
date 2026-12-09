import os
import uuid
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.orm import Session
from .config import MAX_DOC_BYTES, MAX_IMAGE_BYTES, UPLOAD_DIR
from .db import get_db
from .models import Document, Donation
from .security import current_user
from .services.status import NGO_CAN_SEE

router = APIRouter()

ALLOWED_TYPES = {
    "donor": {"fssai_certificate", "profile_image", "food_image"},
    "ngo": {"ngo_registration_certificate", "cert_12a", "cert_80g", "rep_id", "profile_image"},
}
IMAGE_ONLY = {"profile_image", "food_image"}


def sniff(data: bytes):
    """Identify the file from its contents (never trust the client's filename or content-type)."""
    if data.startswith(b"\xff\xd8\xff"):
        return "image/jpeg", ".jpg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png", ".png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp", ".webp"
    if data.startswith(b"%PDF-"):
        return "application/pdf", ".pdf"
    return None, None


@router.post("/files")
async def upload(doc_type: str = Form(...), file: UploadFile = File(...),
                 db: Session = Depends(get_db), user=Depends(current_user)):
    if doc_type not in ALLOWED_TYPES.get(user.role, set()):
        raise HTTPException(403, "You can't upload this kind of document")
    limit = MAX_IMAGE_BYTES if doc_type in IMAGE_ONLY else MAX_DOC_BYTES
    data = await file.read(limit + 1)
    if len(data) > limit:
        raise HTTPException(413, f"File is too large (maximum {limit // (1024 * 1024)} MB)")
    if not data:
        raise HTTPException(422, "The file is empty")
    mime, ext = sniff(data)
    if not mime or (doc_type in IMAGE_ONLY and mime == "application/pdf"):
        raise HTTPException(422, "Upload a JPG, PNG or WebP image" if doc_type in IMAGE_ONLY else "Upload a PDF, JPG, PNG or WebP file")

    os.makedirs(UPLOAD_DIR, exist_ok=True)
    stored = uuid.uuid4().hex + ext
    with open(os.path.join(UPLOAD_DIR, stored), "wb") as fh:
        fh.write(data)
    doc = Document(owner_id=user.id, doc_type=doc_type, original_name=os.path.basename(file.filename or "upload")[:200],
                   stored_name=stored, mime=mime, size=len(data))
    db.add(doc)
    db.commit()
    return doc.to_dict()


def can_view(db, user, doc) -> bool:
    if user.role == "admin" or doc.owner_id == user.id:
        return True
    if doc.doc_type == "food_image" and user.role == "ngo":  # NGOs may see photos of food they can request
        d = db.scalar(select(Donation).where(Donation.image_doc_id == doc.id))
        return bool(d) and d.status in NGO_CAN_SEE
    return False


@router.get("/files/{doc_id}")
def download(doc_id: int, db: Session = Depends(get_db), user=Depends(current_user)):
    doc = db.get(Document, doc_id)
    if not doc or not can_view(db, user, doc):
        raise HTTPException(404, "File not found")  # same answer for "missing" and "not yours"
    path = os.path.join(UPLOAD_DIR, doc.stored_name)
    if not os.path.isfile(path):
        raise HTTPException(404, "File not found")
    return FileResponse(path, media_type=doc.mime, content_disposition_type="inline",
                        headers={"X-Content-Type-Options": "nosniff", "Cache-Control": "private, max-age=300"})
