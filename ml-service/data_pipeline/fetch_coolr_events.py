"""
Fetches REAL historical landslide event points from NASA's COOLR
(Cooperative Open Online Landslide Repository) for a bounding box.

COOLR is a live, public ArcGIS FeatureServer maintained by NASA Goddard:
  https://gis.earthdata.nasa.gov/gis05/rest/services/Landslides/COOLR_Events_Points/FeatureServer
No API key is required. This script queries it directly.

Known limitation (documented honestly, not glossed over): COOLR is a global,
citizen-science-augmented catalog. Coverage is biased toward well-reported,
English-language-documented, and higher-population-impact events. For a
specific region like North-Eastern India, the catalog may return relatively
few points compared to the true historical landslide frequency there. Treat
this as a real but sparse and biased sample, not a complete inventory.

Usage:
    python fetch_coolr_events.py --bbox 88,22,97,29 --out raw_coolr_ne_india.csv

--bbox is minLon,minLat,maxLon,maxLat. The default covers North-Eastern India
(Assam, Meghalaya, Mizoram, Manipur, Nagaland, Tripura, Sikkim, Arunachal Pradesh)
plus a margin, since the source catalog is not divided by Indian state boundaries.
"""

import argparse
import csv
import re
import sys
import time
import requests

COOLR_QUERY_URL = (
    "https://gis.earthdata.nasa.gov/gis05/rest/services/Landslides/"
    "COOLR_Events_Points/FeatureServer/0/query"
)

DATE_PATTERN = re.compile(r"(\d{4})-(\d{2})-(\d{2})")


def fetch_events(min_lon: float, min_lat: float, max_lon: float, max_lat: float) -> list:
    params = {
        "where": "1=1",
        "outFields": "*",
        "f": "geojson",
        "geometry": f"{min_lon},{min_lat},{max_lon},{max_lat}",
        "geometryType": "esriGeometryEnvelope",
        "spatialRel": "esriSpatialRelIntersects",
        "inSR": "4326",
        "outSR": "4326",
    }

    resp = requests.get(COOLR_QUERY_URL, params=params, timeout=30)
    resp.raise_for_status()
    data = resp.json()

    if "features" not in data:
        print("Unexpected response from COOLR (no 'features' key):", data, file=sys.stderr)
        return []

    events = []
    for feature in data["features"]:
        props = feature.get("properties", {})
        geom = feature.get("geometry", {})
        coords = geom.get("coordinates")
        if not coords:
            continue
        lon, lat = coords[0], coords[1]

        event_date = extract_date(props)

        events.append(
            {
                "latitude": lat,
                "longitude": lon,
                "event_date": event_date,
                "title": props.get("title") or props.get("Title") or "",
                "ls_trigger": props.get("ls_trigger") or props.get("trigger") or "",
                "ls_type": props.get("ls_type") or props.get("type") or "",
                "source": "NASA COOLR",
            }
        )
    return events


def extract_date(props: dict) -> str:
    """COOLR's documented convention is that the event date is embedded in the
    'title' field as YYYY-MM-DD. Some records also carry a dedicated date field
    under varying names depending on the source inventory, so we check those
    first and fall back to parsing the title."""
    for key in ("event_date", "ev_date", "date", "Event_Date", "EVENT_DATE"):
        if props.get(key):
            match = DATE_PATTERN.search(str(props[key]))
            if match:
                return match.group(0)

    title = props.get("title") or props.get("Title") or ""
    match = DATE_PATTERN.search(title)
    if match:
        return match.group(0)

    return ""


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--bbox",
        default="87,21,98,29.5",
        help="minLon,minLat,maxLon,maxLat (default covers North-Eastern India with margin)",
    )
    parser.add_argument("--out", default="raw_coolr_ne_india.csv")
    args = parser.parse_args()

    min_lon, min_lat, max_lon, max_lat = (float(x) for x in args.bbox.split(","))

    print(f"Querying COOLR for bbox {args.bbox} ...")
    events = fetch_events(min_lon, min_lat, max_lon, max_lat)
    print(f"Retrieved {len(events)} raw event records.")

    events_with_dates = [e for e in events if e["event_date"]]
    print(f"{len(events_with_dates)} of those have a parseable event date (usable for training).")

    with open(args.out, "w", newline="") as f:
        writer = csv.DictWriter(
            f, fieldnames=["latitude", "longitude", "event_date", "title", "ls_trigger", "ls_type", "source"]
        )
        writer.writeheader()
        writer.writerows(events_with_dates)

    print(f"Saved to {args.out}")
    print(
        "NOTE: COOLR is a real NASA catalog, but coverage for North-Eastern India specifically "
        "may be sparse due to known reporting bias in citizen-science/global catalogs. Inspect "
        "the output file before relying on it for training."
    )


if __name__ == "__main__":
    main()
