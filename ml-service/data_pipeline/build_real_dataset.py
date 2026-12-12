"""
Builds a labeled training dataset for the landslide risk model using REAL
data sources — no fabricated values:

  1. Positive examples: real NASA COOLR landslide events (from
     fetch_coolr_events.py's output) in/near North-Eastern India.
  2. Negative examples: randomly sampled location/date pairs within the same
     region and time range that have NO recorded COOLR event nearby. This is
     "pseudo-absence" sampling, a standard but imperfect technique in
     landslide susceptibility modeling — absence of a *report* is not proof
     a landslide didn't happen, especially in an under-reported region. This
     is documented here explicitly so it isn't mistaken for verified ground
     truth negatives.
  3. For every example (positive and negative), real environmental features
     are fetched:
       - rainfall_24h / rainfall_72h: real daily precipitation sums from the
         Open-Meteo Historical Weather API (archive-api.open-meteo.com),
         summed over the day(s) before the event/sample date.
       - forecast_rainfall: approximated using real rainfall on the sample
         date + the following day (since these are historical dates, a true
         "live forecast" can't be reconstructed — this is a documented
         simplification, not a fabricated number).
       - elevation: real elevation from Open-Meteo's Elevation API
         (Copernicus GLO-90 DEM).
       - slope: estimated from real elevation differences between the point
         and four points offset ~500m in each cardinal direction (a genuine,
         if coarse, DEM-derived slope estimate).
       - historical_landslide_count: real count of other COOLR events within
         50km of this point, computed directly from the fetched catalog.
       - terrain_susceptibility: NOT an independent official layer (no free
         API for India-specific geological susceptibility mapping was
         available) — computed as a transparent proxy from real slope +
         elevation banding. Documented as a proxy, not ground truth.
       - soil_moisture: no free historical soil-moisture API was available
         either; kept as the same rainfall-based proxy used elsewhere in
         this project, applied consistently to positives and negatives.

Usage:
    python build_real_dataset.py --events raw_coolr_ne_india.csv --out ../app/data/real_landslide_dataset.csv

Requires network access to:
    archive-api.open-meteo.com
    api.open-meteo.com
(Both are free, keyless APIs — see README for details.)
"""

import argparse
import csv
import random
import time
from datetime import datetime, timedelta

import requests

ARCHIVE_URL = "https://archive-api.open-meteo.com/v1/archive"
ELEVATION_URL = "https://api.open-meteo.com/v1/elevation"

OFFSET_DEG = 0.0045  # ~500m at these latitudes, used for slope estimation
REQUEST_SLEEP_SECONDS = 0.3  # be polite to free public APIs


def load_events(path: str) -> list:
    with open(path) as f:
        rows = list(csv.DictReader(f))
    for r in rows:
        r["latitude"] = float(r["latitude"])
        r["longitude"] = float(r["longitude"])
    return rows


def haversine_km(lat1, lon1, lat2, lon2):
    from math import radians, sin, cos, sqrt, atan2

    R = 6371
    dlat, dlon = radians(lat2 - lat1), radians(lon2 - lon1)
    a = sin(dlat / 2) ** 2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(dlon / 2) ** 2
    return R * 2 * atan2(sqrt(a), sqrt(1 - a))


def sample_negatives(events: list, bbox, n: int, min_distance_km: float = 20) -> list:
    min_lon, min_lat, max_lon, max_lat = bbox
    dates = [datetime.strptime(e["event_date"], "%Y-%m-%d") for e in events if e["event_date"]]
    date_min, date_max = min(dates), max(dates)

    negatives = []
    attempts = 0
    while len(negatives) < n and attempts < n * 50:
        attempts += 1
        lat = random.uniform(min_lat, max_lat)
        lon = random.uniform(min_lon, max_lon)
        too_close = any(haversine_km(lat, lon, e["latitude"], e["longitude"]) < min_distance_km for e in events)
        if too_close:
            continue
        random_days = random.randint(0, (date_max - date_min).days)
        sample_date = date_min + timedelta(days=random_days)
        negatives.append({"latitude": lat, "longitude": lon, "event_date": sample_date.strftime("%Y-%m-%d")})

    return negatives


def fetch_rainfall(lat: float, lon: float, event_date: str) -> dict:
    """Real historical daily precipitation from Open-Meteo's archive API,
    covering 3 days before the event through 1 day after it."""
    d = datetime.strptime(event_date, "%Y-%m-%d")
    start = (d - timedelta(days=3)).strftime("%Y-%m-%d")
    end = (d + timedelta(days=1)).strftime("%Y-%m-%d")

    params = {
        "latitude": lat,
        "longitude": lon,
        "start_date": start,
        "end_date": end,
        "daily": "precipitation_sum",
        "timezone": "UTC",
    }
    resp = requests.get(ARCHIVE_URL, params=params, timeout=20)
    resp.raise_for_status()
    data = resp.json()

    daily = data.get("daily", {})
    dates = daily.get("time", [])
    precip = daily.get("precipitation_sum", [])
    by_date = dict(zip(dates, [p if p is not None else 0.0 for p in precip]))

    day0 = event_date
    day_minus1 = (d - timedelta(days=1)).strftime("%Y-%m-%d")
    day_minus2 = (d - timedelta(days=2)).strftime("%Y-%m-%d")
    day_minus3 = (d - timedelta(days=3)).strftime("%Y-%m-%d")
    day_plus1 = (d + timedelta(days=1)).strftime("%Y-%m-%d")

    rainfall_24h = by_date.get(day0, 0.0)
    rainfall_72h = sum(by_date.get(dt, 0.0) for dt in [day_minus2, day_minus1, day0])
    forecast_rainfall_proxy = by_date.get(day0, 0.0) + by_date.get(day_plus1, 0.0)

    return {
        "rainfall_24h": round(rainfall_24h, 1),
        "rainfall_72h": round(rainfall_72h, 1),
        "forecast_rainfall": round(forecast_rainfall_proxy, 1),
    }


def fetch_elevation_and_slope(lat: float, lon: float) -> dict:
    """Real elevation for the center point plus 4 cardinal offsets (~500m),
    used to estimate slope as the steepest real gradient among them."""
    points = [
        (lat, lon),
        (lat + OFFSET_DEG, lon),
        (lat - OFFSET_DEG, lon),
        (lat, lon + OFFSET_DEG),
        (lat, lon - OFFSET_DEG),
    ]
    lats = ",".join(str(p[0]) for p in points)
    lons = ",".join(str(p[1]) for p in points)

    resp = requests.get(ELEVATION_URL, params={"latitude": lats, "longitude": lons}, timeout=20)
    resp.raise_for_status()
    elevations = resp.json().get("elevation", [])

    if len(elevations) < 5 or any(e is None for e in elevations):
        return {"elevation": elevations[0] if elevations else 0, "slope": 0}

    center = elevations[0]
    offset_distance_m = OFFSET_DEG * 111_000  # approx meters per degree latitude
    max_grade = 0.0
    for e in elevations[1:]:
        rise = abs(e - center)
        grade_deg = __import__("math").degrees(__import__("math").atan2(rise, offset_distance_m))
        max_grade = max(max_grade, grade_deg)

    return {"elevation": round(center, 1), "slope": round(max_grade, 1)}


def compute_historical_count(lat: float, lon: float, before_date: str, all_events: list, radius_km=50) -> int:
    d = datetime.strptime(before_date, "%Y-%m-%d")
    count = 0
    for e in all_events:
        if not e.get("event_date"):
            continue
        try:
            ed = datetime.strptime(e["event_date"], "%Y-%m-%d")
        except ValueError:
            continue
        if ed >= d:
            continue
        if haversine_km(lat, lon, e["latitude"], e["longitude"]) <= radius_km:
            count += 1
    return count


def terrain_susceptibility_proxy(slope: float, elevation: float) -> float:
    """Transparent proxy, NOT an independent susceptibility layer: steeper
    slope and mid-range mountainous elevation (where most NE India landslide
    activity historically concentrates) push this higher. Documented as a
    proxy so it is never mistaken for an official geological survey."""
    slope_component = min(1.0, slope / 60) * 70
    elevation_component = min(1.0, elevation / 2000) * 30
    return round(slope_component + elevation_component, 1)


def soil_moisture_proxy(rainfall_72h: float) -> float:
    return round(min(100, (rainfall_72h / 150) * 100), 1)


def build_row(lat, lon, event_date, label, all_events):
    rainfall = fetch_rainfall(lat, lon, event_date)
    time.sleep(REQUEST_SLEEP_SECONDS)
    terrain = fetch_elevation_and_slope(lat, lon)
    time.sleep(REQUEST_SLEEP_SECONDS)
    hist_count = compute_historical_count(lat, lon, event_date, all_events)

    return {
        "latitude": lat,
        "longitude": lon,
        "event_date": event_date,
        "rainfall_24h": rainfall["rainfall_24h"],
        "rainfall_72h": rainfall["rainfall_72h"],
        "forecast_rainfall": rainfall["forecast_rainfall"],
        "slope": terrain["slope"],
        "elevation": terrain["elevation"],
        "soil_moisture": soil_moisture_proxy(rainfall["rainfall_72h"]),
        "historical_landslide_count": hist_count,
        "terrain_susceptibility": terrain_susceptibility_proxy(terrain["slope"], terrain["elevation"]),
        "label": label,  # 1 = real recorded landslide event, 0 = pseudo-absence sample
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--events", default="raw_coolr_ne_india.csv")
    parser.add_argument("--out", default="../app/data/real_landslide_dataset.csv")
    parser.add_argument("--bbox", default="87,21,98,29.5")
    parser.add_argument("--negative-ratio", type=float, default=1.5, help="negatives per positive")
    args = parser.parse_args()

    bbox = tuple(float(x) for x in args.bbox.split(","))
    events = load_events(args.events)
    print(f"Loaded {len(events)} real COOLR events with dates.")

    if len(events) < 5:
        print(
            "WARNING: very few usable events were found for this region. The resulting dataset "
            "will be small and any model trained on it should be treated as illustrative, not "
            "production-grade. Consider widening --bbox or supplementing with another regional "
            "landslide inventory (e.g. a state Disaster Management Authority dataset) if available."
        )

    n_negatives = max(1, int(len(events) * args.negative_ratio))
    negatives = sample_negatives(events, bbox, n_negatives)
    print(f"Sampled {len(negatives)} pseudo-absence negative points (see script docstring for caveats).")

    rows = []
    total = len(events) + len(negatives)
    done = 0

    for e in events:
        try:
            rows.append(build_row(e["latitude"], e["longitude"], e["event_date"], 1, events))
        except Exception as err:
            print(f"  Skipping event at ({e['latitude']}, {e['longitude']}): {err}")
        done += 1
        print(f"  [{done}/{total}] processed", end="\r")

    for n in negatives:
        try:
            rows.append(build_row(n["latitude"], n["longitude"], n["event_date"], 0, events))
        except Exception as err:
            print(f"  Skipping negative at ({n['latitude']}, {n['longitude']}): {err}")
        done += 1
        print(f"  [{done}/{total}] processed", end="\r")

    print()
    with open(args.out, "w", newline="") as f:
        fieldnames = [
            "latitude", "longitude", "event_date",
            "rainfall_24h", "rainfall_72h", "forecast_rainfall",
            "slope", "elevation", "soil_moisture",
            "historical_landslide_count", "terrain_susceptibility", "label",
        ]
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)

    print(f"Saved {len(rows)} real-data-derived rows to {args.out}")
    print(f"Positives (real recorded events): {sum(1 for r in rows if r['label'] == 1)}")
    print(f"Negatives (pseudo-absence samples): {sum(1 for r in rows if r['label'] == 0)}")


if __name__ == "__main__":
    main()
