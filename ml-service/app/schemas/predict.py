from pydantic import BaseModel, Field


class PredictRequest(BaseModel):
    rainfall_24h: float = Field(..., ge=0)
    rainfall_72h: float = Field(..., ge=0)
    forecast_rainfall: float = Field(..., ge=0)
    slope: float = Field(..., ge=0, le=90)
    elevation: float = Field(..., ge=0)
    soil_moisture: float = Field(..., ge=0, le=100)
    historical_landslide_count: int = Field(..., ge=0)
    terrain_susceptibility: float = Field(..., ge=0, le=100)


class PredictResponse(BaseModel):
    riskScore: float
    riskLevel: str
    confidence: float
    featureImportance: dict
    modelVersion: str
    modelStatus: str  # "REAL_DATA_PROTOTYPE" or "SYNTHETIC_PROTOTYPE" — see risk_model.py docstring.
    # Neither value means "VALIDATED_OPERATIONAL_MODEL"; that label is reserved for a model that
    # has been through proper spatial cross-validation and expert geological review.
