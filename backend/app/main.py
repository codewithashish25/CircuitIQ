from __future__ import annotations

import logging
from io import BytesIO
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image, UnidentifiedImageError
from pydantic import BaseModel, Field
from pydantic_settings import BaseSettings, SettingsConfigDict
from google import genai
from google.genai import types
from starlette.concurrency import run_in_threadpool

logger = logging.getLogger("circuitiq.api")

MAX_IMAGE_BYTES = 10 * 1024 * 1024
MAX_IMAGE_PIXELS = 25_000_000
ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}

class Settings(BaseSettings):
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash-lite"

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")


settings = Settings()


def generate_circuit_analysis(image_data: bytes, mime_type: str) -> CircuitAnalysis:
    client = genai.Client(api_key=settings.gemini_api_key)
    response = client.models.generate_content(
        model=settings.gemini_model,
        contents=[
            types.Part.from_bytes(data=image_data, mime_type=mime_type),
            "Analyze this circuit diagram. Only state what is visible or strongly supported. "
            "Do not invent unreadable component values or connections. Describe visible wire "
            "connections in plain language and cite their visual evidence. Treat concerns as possible "
            "review points, not definitive safety judgments. Include brief visual evidence and "
            "confidence from 0 to 1 for each component, connection, and concern. If this is not a circuit, say so.",
        ],
        config=types.GenerateContentConfig(response_mime_type="application/json", response_schema=CircuitAnalysis),
    )
    if response.parsed is None:
        raise ValueError("Gemini returned no structured analysis")
    return response.parsed


class Component(BaseModel):
    name: str
    value: str | None = None
    confidence: float = Field(ge=0, le=1)
    evidence: str


class Concern(BaseModel):
    title: str
    explanation: str
    confidence: float = Field(ge=0, le=1)
    evidence: str


class Connection(BaseModel):
    description: str
    confidence: float = Field(ge=0, le=1)
    evidence: str


class CircuitAnalysis(BaseModel):
    is_circuit_diagram: bool
    summary: str
    components: list[Component]
    connections: list[Connection]
    explanation: str
    concerns: list[Concern]
    limitations: list[str]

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
            if width * height > MAX_IMAGE_PIXELS:
                raise HTTPException(status_code=413, detail="Image dimensions must be 25 megapixels or smaller.")
            image_format = image.format
            image.verify()
    except UnidentifiedImageError as exc:
        raise HTTPException(status_code=415, detail="The uploaded file is not a supported image.") from exc
    except OSError as exc:
        raise HTTPException(status_code=415, detail="The image file could not be read.") from exc
    if not settings.gemini_api_key:
        raise HTTPException(status_code=503, detail="Gemini is not configured. Set GEMINI_API_KEY on the server.")
    try:
        analysis = await run_in_threadpool(generate_circuit_analysis, contents, f"image/{image_format.lower()}")
    except Exception as exc:
        logger.exception("Gemini circuit analysis failed")
        raise HTTPException(status_code=502, detail="Gemini could not analyze this image right now. Try a clearer image or try again shortly.") from exc
    return {"filename": file.filename or "circuit-image", "format": image_format,
            "width": width, "height": height, "analysis": analysis.model_dump()}

