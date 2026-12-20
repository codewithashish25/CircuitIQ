from io import BytesIO

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image, UnidentifiedImageError

MAX_IMAGE_BYTES = 10 * 1024 * 1024
ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}

app = FastAPI(
    title="CircuitIQ API",
    description="API for analyzing circuit diagram images.",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


@app.get("/api/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/api/analyze")
async def analyze(file: UploadFile = File(...)) -> dict[str, object]:
    contents = await file.read(MAX_IMAGE_BYTES + 1)
    if not contents:
        raise HTTPException(status_code=400, detail="Choose an image to upload.")
    if len(contents) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="Images must be 10 MB or smaller.")
    try:
        with Image.open(BytesIO(contents)) as image:
            if image.format not in ALLOWED_FORMATS:
                raise HTTPException(status_code=415, detail="Use a PNG, JPEG, or WebP image.")
            width, height = image.size
            image_format = image.format
            image.verify()
    except UnidentifiedImageError as exc:
        raise HTTPException(status_code=415, detail="The uploaded file is not a supported image.") from exc
    except OSError as exc:
        raise HTTPException(status_code=415, detail="The image file could not be read.") from exc
    return {"status": "uploaded", "filename": file.filename or "circuit-image", "format": image_format,
            "width": width, "height": height,
            "message": "Image received. AI circuit analysis is coming next."}

