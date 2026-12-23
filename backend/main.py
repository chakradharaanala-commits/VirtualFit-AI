import io
import os
import uuid
from pathlib import Path

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from PIL import Image, UnidentifiedImageError

app = FastAPI(title="VirtualFit AI Backend")

# Frontend URLs
frontend_origins = os.getenv(
    "FRONTEND_ORIGINS",
    "http://localhost:5173"
).split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in frontend_origins],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Persistent upload directory
UPLOAD_DIR = Path(os.getenv("UPLOAD_DIR", "uploads"))
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

MAX_FILE_SIZE = 10 * 1024 * 1024
ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}


@app.get("/")
def home():
    return {
        "message": "VirtualFit AI Backend is running!"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "project": "VirtualFit AI"
    }


async def read_valid_image(upload: UploadFile):
    data = await upload.read()

    if not data:
        raise HTTPException(400, "Uploaded image is empty.")

    if len(data) > MAX_FILE_SIZE:
        raise HTTPException(413, "Image must be smaller than 10 MB.")

    try:
        image = Image.open(io.BytesIO(data))
        image.load()

        if image.format not in ALLOWED_FORMATS:
            raise HTTPException(
                400,
                "Only JPEG, PNG and WEBP images are supported."
            )

        return image.convert("RGB")

    except UnidentifiedImageError:
        raise HTTPException(400, "Invalid image file.")


@app.post("/try-on/upload")
async def upload_images(
    person_image: UploadFile = File(...),
    garment_image: UploadFile = File(...)
):
    try:
        person = await read_valid_image(person_image)
        garment = await read_valid_image(garment_image)

        session_id = str(uuid.uuid4())

        person_path = UPLOAD_DIR / f"{session_id}_person.jpg"
        garment_path = UPLOAD_DIR / f"{session_id}_garment.jpg"

        person.save(person_path, quality=95)
        garment.save(garment_path, quality=95)

        return {
            "success": True,
            "message": "Both images uploaded successfully!",
            "session_id": session_id,
            "person_image": str(person_path),
            "garment_image": str(garment_path)
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )
