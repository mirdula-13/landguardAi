"""
LandGuard AI - ML Service (FastAPI)

Provides POST /predict for landslide risk scoring using an XGBoost model.
This is a prototype-model service: see services/risk_model.py for details
on how the model is trained in the absence of a real labeled dataset.

If this service is unreachable, the Node.js backend automatically falls
back to its own rule-based risk engine (see backend/src/services/riskEngine.ts).
"""

import logging
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.schemas.predict import PredictRequest, PredictResponse
from app.services.risk_model import load_or_train_model, predict, _load_metadata

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("landguard-ml")

app = FastAPI(
    title="LandGuard AI - ML Service",
    description="Landslide risk prediction service (prototype model).",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

_model = None


@app.on_event("startup")
def startup_event():
    global _model
    logger.info("Loading or training landslide risk model...")
    _model = load_or_train_model()
    logger.info("Model ready.")


@app.get("/")
def root():
    return {"service": "LandGuard AI ML Service", "status": "running"}


@app.get("/health")
def health():
    return {"status": "ok", "modelLoaded": _model is not None}


@app.get("/model-info")
def model_info():
    """Reports which training mode is currently active — real-data classifier
    vs. synthetic fallback regressor — and honest metadata about it."""
    return _load_metadata()


@app.post("/predict", response_model=PredictResponse)
def predict_endpoint(payload: PredictRequest):
    if _model is None:
        raise HTTPException(status_code=503, detail="Model is not loaded yet.")
    try:
        result = predict(_model, payload.model_dump())
        return result
    except Exception as e:
        logger.exception("Prediction failed")
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")
