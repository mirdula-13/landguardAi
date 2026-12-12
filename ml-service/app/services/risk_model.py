"""
Loads (or trains, if no saved model exists) the landslide risk model.

Two training paths, chosen automatically based on what data is available:

  MODE 1 — REAL DATA (preferred): if app/data/real_landslide_dataset.csv
  exists (built by data_pipeline/build_real_dataset.py from real NASA COOLR
  landslide events + real Open-Meteo historical rainfall + real Open-Meteo
  elevation), an XGBoost CLASSIFIER is trained on those real, labeled
  examples. Its predicted probability of "landslide event" becomes the risk
  score. modelStatus is reported as "REAL_DATA_PROTOTYPE".

  MODE 2 — SYNTHETIC FALLBACK: if no real dataset is present, this module
  trains an XGBoost REGRESSOR on synthetically generated data (same
  weighting philosophy as the Node.js rule-based fallback engine, plus
  noise), purely so the ML pipeline has something to run end-to-end.
  modelStatus is reported as "SYNTHETIC_PROTOTYPE".

IMPORTANT — read this before treating either mode as "validated":
Even MODE 1 does not produce a "VALIDATED_OPERATIONAL_MODEL". Real event
data from a sparse regional catalog, combined with pseudo-absence negative
sampling (see build_real_dataset.py docstring), is a legitimate improvement
over pure synthetic data, but it has not been through proper spatial
cross-validation, expert geological review, or held-out regional testing.
Treat it as a real-data-informed prototype, not an operationally validated
model, until that validation work is done.
"""

import os
import json
import numpy as np
import pandas as pd
import xgboost as xgb
import joblib

FEATURES = [
    "rainfall_24h",
    "rainfall_72h",
    "forecast_rainfall",
    "slope",
    "elevation",
    "soil_moisture",
    "historical_landslide_count",
    "terrain_susceptibility",
]

MODEL_PATH = os.environ.get("MODEL_PATH", "app/models/landslide_risk_model.joblib")
METADATA_PATH = os.environ.get("MODEL_METADATA_PATH", "app/models/model_metadata.json")
REAL_DATASET_PATH = os.environ.get("REAL_DATASET_PATH", "app/data/real_landslide_dataset.csv")

SYNTHETIC_MODEL_VERSION = "ml-synthetic-prototype-v1"
REAL_MODEL_VERSION = "ml-real-data-prototype-v1"


# ---------------------------------------------------------------------------
# MODE 2: synthetic fallback (used only when no real dataset is present)
# ---------------------------------------------------------------------------
def _synthetic_label(row: dict) -> float:
    norm = {
        "rainfall_24h": min(1, row["rainfall_24h"] / 150),
        "rainfall_72h": min(1, row["rainfall_72h"] / 300),
        "forecast_rainfall": min(1, row["forecast_rainfall"] / 250),
        "slope": min(1, row["slope"] / 60),
        "soil_moisture": min(1, row["soil_moisture"] / 100),
        "historical": min(1, row["historical_landslide_count"] / 10),
        "terrain": min(1, row["terrain_susceptibility"] / 100),
    }
    weights = {
        "rainfall_24h": 0.18, "rainfall_72h": 0.14, "forecast_rainfall": 0.16,
        "slope": 0.17, "soil_moisture": 0.10, "historical": 0.12, "terrain": 0.13,
    }
    score = sum(norm[k] * weights[k] for k in weights)
    noise = np.random.normal(0, 0.04)
    return float(np.clip((score + noise) * 100, 0, 100))


def train_synthetic_dataset(n_samples: int = 4000):
    rng = np.random.default_rng(42)
    data = {
        "rainfall_24h": rng.uniform(0, 200, n_samples),
        "rainfall_72h": rng.uniform(0, 400, n_samples),
        "forecast_rainfall": rng.uniform(0, 300, n_samples),
        "slope": rng.uniform(0, 70, n_samples),
        "elevation": rng.uniform(0, 3000, n_samples),
        "soil_moisture": rng.uniform(0, 100, n_samples),
        "historical_landslide_count": rng.integers(0, 15, n_samples),
        "terrain_susceptibility": rng.uniform(0, 100, n_samples),
    }
    df = pd.DataFrame(data)
    df["risk_score"] = df.apply(lambda r: _synthetic_label(r.to_dict()), axis=1)

    model = xgb.XGBRegressor(
        n_estimators=150, max_depth=4, learning_rate=0.08,
        subsample=0.9, colsample_bytree=0.9,
        objective="reg:squarederror", random_state=42,
    )
    model.fit(df[FEATURES], df["risk_score"])

    _save(model, kind="regressor", version=SYNTHETIC_MODEL_VERSION, status="SYNTHETIC_PROTOTYPE",
          dataset_size=n_samples, dataset_description="Synthetically generated (no real landslide dataset was available)")
    return model


# ---------------------------------------------------------------------------
# MODE 1: real-data training (preferred, used automatically when available)
# ---------------------------------------------------------------------------
def train_real_dataset(csv_path: str = REAL_DATASET_PATH):
    df = pd.read_csv(csv_path)
    missing = [c for c in FEATURES + ["label"] if c not in df.columns]
    if missing:
        raise ValueError(f"Real dataset at {csv_path} is missing required columns: {missing}")

    df = df.dropna(subset=FEATURES + ["label"])
    if len(df) < 15 or df["label"].nunique() < 2:
        raise ValueError(
            f"Real dataset at {csv_path} has only {len(df)} usable rows or lacks both classes; "
            "not enough to train a classifier. Fall back to the synthetic model, or fetch more "
            "events / widen the bounding box in the data pipeline."
        )

    X, y = df[FEATURES], df["label"].astype(int)

    model = xgb.XGBClassifier(
        n_estimators=200, max_depth=4, learning_rate=0.06,
        subsample=0.9, colsample_bytree=0.9,
        eval_metric="logloss", random_state=42,
    )
    model.fit(X, y)

    _save(
        model, kind="classifier", version=REAL_MODEL_VERSION, status="REAL_DATA_PROTOTYPE",
        dataset_size=len(df),
        dataset_description=(
            f"{int((y == 1).sum())} real NASA COOLR landslide events + "
            f"{int((y == 0).sum())} pseudo-absence samples, enriched with real Open-Meteo "
            "historical rainfall and elevation data. See data_pipeline/build_real_dataset.py "
            "for full methodology and caveats."
        ),
    )
    return model


def _save(model, kind: str, version: str, status: str, dataset_size: int, dataset_description: str):
    os.makedirs(os.path.dirname(MODEL_PATH), exist_ok=True)
    joblib.dump(model, MODEL_PATH)
    metadata = {
        "kind": kind,  # "classifier" (real data) or "regressor" (synthetic)
        "modelVersion": version,
        "modelStatus": status,
        "datasetSize": dataset_size,
        "datasetDescription": dataset_description,
    }
    with open(METADATA_PATH, "w") as f:
        json.dump(metadata, f, indent=2)


def _load_metadata() -> dict:
    if os.path.exists(METADATA_PATH):
        with open(METADATA_PATH) as f:
            return json.load(f)
    return {
        "kind": "regressor", "modelVersion": SYNTHETIC_MODEL_VERSION,
        "modelStatus": "SYNTHETIC_PROTOTYPE", "datasetSize": 0, "datasetDescription": "unknown",
    }


# ---------------------------------------------------------------------------
# Shared loading / scoring / prediction logic
# ---------------------------------------------------------------------------
def load_or_train_model():
    """Prefers the real-data model. If a real dataset is present but no model
    has been trained on it yet, trains one now. Falls back to the synthetic
    model only when no real dataset is available at all."""
    if os.path.exists(REAL_DATASET_PATH):
        if os.path.exists(MODEL_PATH):
            meta = _load_metadata()
            if meta.get("modelStatus") == "REAL_DATA_PROTOTYPE":
                return joblib.load(MODEL_PATH)
        return train_real_dataset()

    if os.path.exists(MODEL_PATH):
        return joblib.load(MODEL_PATH)
    return train_synthetic_dataset()


def score_to_level(score: float) -> str:
    if score >= 85:
        return "CRITICAL"
    if score >= 70:
        return "VERY_HIGH"
    if score >= 50:
        return "HIGH"
    if score >= 25:
        return "MODERATE"
    return "LOW"


def predict(model, payload: dict) -> dict:
    row = pd.DataFrame([{f: payload[f] for f in FEATURES}])
    meta = _load_metadata()
    is_classifier = meta.get("kind") == "classifier"

    if is_classifier:
        proba = float(model.predict_proba(row)[0][1])  # P(landslide event)
        score = proba * 100
        confidence = 0.65  # still not independently validated — see module docstring
    else:
        score = float(model.predict(row)[0])
        confidence = 0.55

    score = float(np.clip(score, 0, 100))

    booster = model.get_booster()
    importance = booster.get_score(importance_type="gain")
    if importance and list(importance.keys())[0].startswith("f") and list(importance.keys())[0][1:].isdigit():
        importance = {FEATURES[int(k[1:])]: v for k, v in importance.items()}
    total = sum(importance.values()) or 1
    importance_normalized = {k: round(v / total, 3) for k, v in importance.items()}

    return {
        "riskScore": round(score, 1),
        "riskLevel": score_to_level(score),
        "confidence": confidence,
        "featureImportance": importance_normalized,
        "modelVersion": meta.get("modelVersion", SYNTHETIC_MODEL_VERSION),
        "modelStatus": meta.get("modelStatus", "SYNTHETIC_PROTOTYPE"),
    }
