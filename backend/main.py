import time
from typing import Literal

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from predictor import NusaGuardPredictor

app = FastAPI(
    title="NusaGuard AI Moderator API",
    description="REST API untuk pembersihan teks bahasa Indonesia dan moderasi komentar real-time.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

predictor = NusaGuardPredictor()


class PredictRequest(BaseModel):
    author: str = Field(default="Pengunjung_Anonim", min_length=1)
    text: str = Field(..., min_length=1)


class Probabilities(BaseModel):
    aman: float
    spam: float
    hate_speech: float


class PredictResponse(BaseModel):
    raw_text: str
    clean_text: str
    label: Literal["aman", "spam", "hate_speech"]
    confidence: float
    probabilities: Probabilities
    latency_ms: float


class HealthResponse(BaseModel):
    status: str
    model_loaded: bool
    mode: str


@app.get("/api/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    """Return server status and whether the ML model artifact is loaded."""
    return HealthResponse(
        status="ok",
        model_loaded=predictor.model_loaded,
        mode=predictor.mode,
    )


@app.post("/api/predict", response_model=PredictResponse)
def predict_comment(payload: PredictRequest) -> PredictResponse:
    """Preprocess comment text and classify it into aman, spam, or hate_speech."""
    start_time = time.perf_counter()
    result = predictor.predict(payload.text)
    elapsed_ms = round((time.perf_counter() - start_time) * 1000, 2)

    return PredictResponse(
        raw_text=result["raw_text"],
        clean_text=result["clean_text"],
        label=result["label"],
        confidence=result["confidence"],
        probabilities=Probabilities(**result["probabilities"]),
        latency_ms=elapsed_ms,
    )
