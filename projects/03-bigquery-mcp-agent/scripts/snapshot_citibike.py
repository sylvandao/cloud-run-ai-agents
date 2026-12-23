"""Snapshot the public Citi Bike GBFS station feed for the static showcase site.

The browser demo on GitHub Pages cannot call BigQuery (that would need a
billed project and credentials), and the GBFS feed does not send CORS headers,
so this script saves a small, dated snapshot of *real* station metadata that the
page can load from the same origin.

Usage (no credentials needed, free):
    python3 scripts/snapshot_citibike.py ../../docs/data/citibike_stations.json
"""

from __future__ import annotations

import json
import sys
import urllib.request
from datetime import datetime, timezone

FEED = "https://gbfs.citibikenyc.com/gbfs/en/station_information.json"


def fetch(url: str = FEED, timeout: int = 30) -> dict:
    req = urllib.request.Request(url, headers={"User-Agent": "cloud-run-ai-agents-snapshot/1.0"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:  # noqa: S310 - fixed https URL
        return json.load(resp)


def slim(feed: dict) -> list[dict]:
    """Keep only the fields the demo needs, with validated types."""
    out = []
    for s in feed.get("data", {}).get("stations", []):
        try:
            lat, lon, cap = float(s["lat"]), float(s["lon"]), int(s.get("capacity") or 0)
        except (KeyError, TypeError, ValueError):
            continue
        # Drop obviously broken coordinates (outside the NYC / Jersey City area).
        if not (40.4 < lat < 41.0 and -74.3 < lon < -73.6):
            continue
        out.append({"n": str(s.get("name", ""))[:80], "lat": round(lat, 5), "lon": round(lon, 5), "cap": cap})
    return out


def main(path: str) -> None:
    feed = fetch()
    stations = slim(feed)
    payload = {
        "source": FEED,
        "license": "Citi Bike System Data - https://citibikenyc.com/data-sharing-policy",
        "captured_at": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
        "count": len(stations),
        "stations": stations,
    }
    with open(path, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))
    print(f"wrote {len(stations)} stations to {path}")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "citibike_stations.json")
