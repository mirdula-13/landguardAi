# LandGuard AI

AI-powered landslide early warning and emergency decision-support system prototype for North-Eastern India (SIH-style).

This is a working full-stack prototype: React/Vite/TypeScript frontend, Node.js/Express/TypeScript backend, MongoDB, and a Python/FastAPI/XGBoost ML microservice with an automatic rule-based fallback. It has been built, typechecked, and runtime-tested end-to-end in this environment (backend and frontend both compile/build cleanly; the ML service was started and successfully served a live `/predict` request).

## What's real vs. what's a labeled prototype

- The rule-based fallback risk engine (`backend/src/services/riskEngine.ts`) is a transparent, explainable heuristic — not scientifically validated.
- The ML service can train on **real data**: `ml-service/data_pipeline/` pulls actual historical landslide events from NASA's COOLR catalog, actual historical rainfall from Open-Meteo's archive API, and actual elevation from Open-Meteo's elevation API (all free, keyless), then trains an XGBoost classifier on them. If you haven't run that pipeline, `train.py` automatically falls back to a synthetic-data regressor instead — either way, every prediction is honestly labeled `REAL_DATA_PROTOTYPE` or `SYNTHETIC_PROTOTYPE` via `GET /model-info` and the `modelStatus` field in `/predict` responses. **Neither label means "validated operational model"** — see `ml-service/data_pipeline/README.md` for exactly what real-data training does and doesn't establish (sparse/biased catalog coverage for NE India, pseudo-absence negative sampling, no spatial cross-validation yet).
- Weather comes live from Open-Meteo (free, no key required) and is cached in MongoDB; if the API is unreachable the app shows last-known data with a "Showing last available data" notice instead of fabricating values.
- Routing uses OSRM's public demo router when reachable, with a distance-based fallback if not.
- SMS delivery is stubbed as an explicit abstraction (`smsService.ts`) that reports "SMS gateway not configured" rather than pretending to send anything — no real SMS provider credentials are available in this prototype.
- Firebase push notifications work if you supply real Firebase Admin credentials in `.env`; without them, notifications are still logged in-app and marked `NOT_CONFIGURED`.
- All historical landslide events and shelter/road records in the seed data are clearly marked `isDemoData: true` and labeled as sample records, not official government data.

## Project layout

```
/frontend      React + Vite + TS + Tailwind + React-Leaflet + Recharts
/backend       Node.js + Express + TypeScript + Mongoose
/ml-service    Python + FastAPI + XGBoost
/data          geojson / sample / seed data placeholders
/docs          additional docs
```

## Running it locally

### Prerequisites
- Node.js 18+
- Python 3.10+
- A MongoDB instance (local `mongod` or MongoDB Atlas)

### 1. Backend

```bash
cd backend
cp .env.example .env      # edit MONGODB_URI etc. as needed
npm install
npm run seed               # loads demo NE-India locations, shelters, historical events, roads, 4 demo users
npm run dev                 # starts on http://localhost:5000
```

Demo login accounts created by the seed script (password `Demo@1234` for all):
- `admin@landguard.demo` — ADMIN
- `officer@landguard.demo` — GOVERNMENT_OFFICER
- `responder@landguard.demo` — EMERGENCY_RESPONDER
- `public@landguard.demo` — PUBLIC_USER

### 2. ML service (optional but recommended)

```bash
cd ml-service
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
python train.py           # trains on real data if present, else the synthetic fallback (see below)
uvicorn app.main:app --reload --port 8000
```

If you skip this step, the backend automatically uses the rule-based fallback engine instead — the app keeps working either way.

**To train on real data instead of synthetic data**, run the pipeline first — it pulls actual
historical landslide events (NASA COOLR) and actual historical weather/elevation (Open-Meteo),
all via free, keyless APIs:

```bash
cd ml-service/data_pipeline
python fetch_coolr_events.py
python build_real_dataset.py
cd .. && python train.py     # now trains the real-data classifier automatically
```

See `ml-service/data_pipeline/README.md` for exactly what this does and doesn't establish —
it's a genuinely better-informed prototype, not a scientifically validated model, and that
distinction is reported honestly by `GET /model-info`.

### 3. Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev                # starts on http://localhost:5173
```

Open http://localhost:5173, sign in with the officer demo account, and the dashboard will auto-select the highest-priority location. The first time you view a location, the backend fetches live weather, runs the risk engine, and stores a prediction — so predictions populate as you click through locations (or let the hourly cron job in `backend/src/jobs/updateJob.ts` do it automatically).

## Demonstration flow

Login → Official Dashboard → highest-risk area is auto-selected → Location Details (Overview tab: weather, 5-day outlook, contributing factors) → Historical tab → Simulation tab (run a rainfall scenario) → Shelters & Routes tab (recommend evacuation routes) → Alert tab (create/approve an alert, which triggers in-app + push notifications to officers).

## Key acceptance-criteria notes

- Highest-risk area is auto-prioritized (`GET /api/risk/top`, ranked by level → score → population → forecast rainfall → historical susceptibility).
- API failures degrade gracefully everywhere (weather, ML, routing) rather than crashing or fabricating data.
- `GET /api/health` reports live status for Weather API, Database, ML Service, Routing Service, and Notification Service.
- `DEMO_MODE=true` in the backend `.env` labels sample data throughout the API responses.

## Known gaps / next steps for a production build

- The real-data pipeline (`ml-service/data_pipeline/`) is a genuine improvement over synthetic training data, but still needs: denser regional data (state Disaster Management Authority records or GSI susceptibility mapping would help a lot — COOLR alone is sparse for NE India), a proper held-out-region validation split, and review by someone with landslide/geotechnical domain expertise before calling it "validated."
- Real DEM/elevation is now available for training rows via the pipeline (Open-Meteo's Copernicus GLO-90 DEM), but the seeded demo `Location` records used for live serving still carry static hand-entered slope/elevation values — wiring the same elevation API into `weatherService.ts`/location creation would close that gap.
- A real SMS provider integration behind `smsService.ts`.
- District/state boundary GeoJSON layers for the map (currently point markers only).
- Automated test suite (Jest scaffolding is included in `backend/package.json`; tests are not yet written).
