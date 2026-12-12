"""
Standalone training script.

If a real dataset exists at app/data/real_landslide_dataset.csv (built via
data_pipeline/fetch_coolr_events.py + data_pipeline/build_real_dataset.py),
this trains the REAL-DATA classifier. Otherwise it trains the synthetic
fallback regressor so the ML pipeline still runs end-to-end.

Usage:
    python train.py
"""

import os
from app.services.risk_model import train_real_dataset, train_synthetic_dataset, REAL_DATASET_PATH

if __name__ == "__main__":
    if os.path.exists(REAL_DATASET_PATH):
        print(f"Found real dataset at {REAL_DATASET_PATH} — training the real-data classifier...")
        train_real_dataset()
        print("Done. modelStatus will report as REAL_DATA_PROTOTYPE.")
        print(
            "Reminder: this is real event + weather + terrain data, but has not been through "
            "spatial cross-validation or expert review — still a prototype, just a better-informed one."
        )
    else:
        print(f"No real dataset found at {REAL_DATASET_PATH}.")
        print("Training the synthetic fallback model instead (illustrative only)...")
        train_synthetic_dataset()
        print("Done. modelStatus will report as SYNTHETIC_PROTOTYPE.")
        print(
            "To train on real data instead, run:\n"
            "  cd data_pipeline\n"
            "  python fetch_coolr_events.py\n"
            "  python build_real_dataset.py\n"
            "  cd .. && python train.py"
        )
