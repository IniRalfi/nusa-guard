import time
from typing import Any, Literal

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from database import (
    delete_comment,
    init_db,
    list_comments,
    restore_comment,
    save_comment,
)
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

init_db()
predictor = NusaGuardPredictor()


class PredictRequest(BaseModel):
    author: str = Field(default="Pengunjung_Anonim", min_length=1)
    text: str = Field(..., min_length=1)
    post_id: str = Field(default="post-nlp-moderasi")
    save: bool = Field(default=True)


class Probabilities(BaseModel):
    aman: float
    spam: float
    hate_speech: float


class TokenTransform(BaseModel):
    original: str
    normalized: str


class PredictionExplanation(BaseModel):
    engine_mode: str
    token_count: int
    removed_urls: list[str]
    removed_mentions: list[str]
    leetspeak_fixes: list[TokenTransform]
    slang_fixes: list[TokenTransform]
    matched_triggers: list[str]
    reasons: list[str]
    confidence_margin: float
    needs_review: bool


class PredictResponse(BaseModel):
    comment_id: str
    raw_text: str
    clean_text: str
    label: Literal["aman", "spam", "hate_speech"]
    confidence: float
    probabilities: Probabilities
    latency_ms: float
    explanation: PredictionExplanation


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
    """Preprocess comment text, classify it, and persist to SQLite."""
    start_time = time.perf_counter()
    result = predictor.predict(payload.text)
    elapsed_ms = round((time.perf_counter() - start_time) * 1000, 2)

    comment_id = "preview"
    if payload.save:
        saved = save_comment(
            post_id=payload.post_id,
            author=payload.author,
            text=result["raw_text"],
            clean_text=result["clean_text"],
            label=result["label"],
            confidence=result["confidence"],
        )
        comment_id = saved["id"]

    return PredictResponse(
        comment_id=comment_id,
        raw_text=result["raw_text"],
        clean_text=result["clean_text"],
        label=result["label"],
        confidence=result["confidence"],
        probabilities=Probabilities(**result["probabilities"]),
        latency_ms=elapsed_ms,
        explanation=PredictionExplanation(**result["explanation"]),
    )


@app.get("/api/comments")
def get_comments() -> dict[str, Any]:
    """Return all public and quarantined comments from SQLite."""
    items = list_comments()
    return {"comments": items}


@app.patch("/api/comments/{comment_id}/restore")
def restore_quarantined_comment(comment_id: str) -> dict[str, Any]:
    """Restore a quarantined comment to the public feed."""
    if not restore_comment(comment_id):
        raise HTTPException(status_code=404, detail="Komentar tidak ditemukan")
    return {"status": "ok", "id": comment_id}


@app.delete("/api/comments/{comment_id}")
def remove_comment(comment_id: str) -> dict[str, Any]:
    """Permanently delete a comment from SQLite."""
    if not delete_comment(comment_id):
        raise HTTPException(status_code=404, detail="Komentar tidak ditemukan")
    return {"status": "ok", "id": comment_id}
