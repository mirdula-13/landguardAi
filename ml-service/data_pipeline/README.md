# Real-data pipeline for the LandGuard AI risk model

This replaces the synthetic training data with **real** sources — no fabricated
values. Everything here calls free, keyless public APIs.

| Data | Source | Notes |
|---|---|---|
| Historical landslide events | [NASA COOLR](https://gis.earthdata.nasa.gov/gis05/rest/services/Landslides/COOLR_Events_Points/FeatureServer) | Global citizen-science + NASA-digitized catalog. Free, no key. Coverage for North-Eastern India specifically may be sparse — see caveats below. |
| Historical rainfall | [Open-Meteo Archive API](https://open-meteo.com/en/docs/historical-weather-api) | Real ERA5-based daily precipitation, back to 1940. Free, no key. |
| Elevation | [Open-Meteo Elevation API](https://open-meteo.com/en/docs/elevation-api) | Real Copernicus GLO-90 DEM (90m resolution). Free, no key. |

## Usage

```bash
cd ml-service
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt

cd data_pipeline
python fetch_coolr_events.py                          # pulls real NE-India landslide events from NASA COOLR
python build_real_dataset.py                          # enriches them with real rainfall/elevation + pseudo-absence negatives

cd ..
python train.py                                        # trains the real-data XGBoost classifier automatically
                                                         # (train.py detects app/data/real_landslide_dataset.csv
                                                         #  and switches modes on its own)

uvicorn app.main:app --reload --port 8000
curl http://localhost:8000/model-info                  # confirm it reports "REAL_DATA_PROTOTYPE"
```

If you skip these steps, `train.py` automatically falls back to the synthetic
model instead, so the app keeps working either way — you just get an honest
`SYNTHETIC_PROTOTYPE` label instead of `REAL_DATA_PROTOTYPE` in every prediction.

## Honest limitations — please read before presenting this as "validated"

- **COOLR is sparse and biased for this specific region.** It's a global catalog
  built from citizen reports, media coverage, and NASA digitization on a
  case-by-case basis — not an exhaustive survey of North-Eastern India. Expect
  tens, not thousands, of usable points in the region. Inspect
  `raw_coolr_ne_india.csv` after running the fetch script before trusting it.
- **Negative examples are pseudo-absence samples**, not verified "no landslide
  happened here" ground truth. A point having no COOLR report doesn't mean no
  landslide occurred there — especially in an under-reported region. This is
  standard practice in landslide susceptibility literature, but it's a modeling
  assumption, not a fact.
- **`forecast_rainfall` for historical training rows is a simplification.** For a
  live prediction it means "rain expected in the coming days"; for a past event
  used in training, we approximate it as rainfall on the event day + the day
  after, since a real forecast can't be reconstructed retroactively. This is a
  known, documented gap between how the feature is used at training time vs.
  serving time.
- **`terrain_susceptibility` is a derived proxy from real slope + elevation**,
  not an independent official susceptibility layer (e.g., from the Geological
  Survey of India). No free API for that was available.
- **`soil_moisture` is a rainfall-based proxy**, applied consistently to both
  positive and negative examples — not a real satellite soil-moisture reading
  (NASA SMAP requires an Earthdata login/token this pipeline doesn't use).
- **No spatial cross-validation or expert review has been done.** A small
  real-data classifier trained this way is a genuinely better-informed
  prototype than the pure-synthetic fallback, but it is still explicitly
  labeled `REAL_DATA_PROTOTYPE`, not `VALIDATED_OPERATIONAL_MODEL`. Getting to
  that label requires: more/denser regional data (state Disaster Management
  Authority records, GSI susceptibility mapping, or a longer COOLR time window),
  a proper held-out-region test split, and review by someone with domain
  expertise in geotechnical/landslide science.

## Extending this further

- If you have access to a real, non-public dataset (e.g., a state Disaster
  Management Authority's landslide register, or GSI's National Landslide
  Susceptibility Mapping output), replace/augment `raw_coolr_ne_india.csv`
  with it — the rest of the pipeline (rainfall/elevation enrichment, training)
  works the same way regardless of where the event points came from.
- NASA SMAP soil moisture data is real and free but requires a NASA Earthdata
  login and token; swapping the `soil_moisture_proxy()` function in
  `build_real_dataset.py` for an actual SMAP API call is a natural next step.
