"""Deterministic reference implementation of the graduation-weekend playbook.

The agent writes and runs its own Python in the Cloud Run sandbox; this module
is the ground truth used to (1) unit-test the playbook, (2) sanity-check the
agent's findings and (3) power the in-browser demo (mirrored in demos.js).
Pure standard library on purpose: it runs anywhere, including the sandbox.
"""

from __future__ import annotations

import csv
from dataclasses import dataclass, field
from pathlib import Path

DATA = Path(__file__).with_name("data") / "pos_2025.csv"

WAIT_THRESHOLD_MIN = 10       # playbook: a bottleneck is a predicted wait above 10 minutes
COMPLEX_SPIKE_ITEMS = 150     # Cold_Brew + Extra_Espresso in one hour
ALT_MILK_SPIKE_OZ = 150       # Alt_Milk_Oz in one hour
CEREMONY_TO_RUSH_MIN = 90     # rush arrives ~90 min after a ceremony starts

# 2026 schedule (same sequence as 2025), from the codelab prompt.
SCHEDULE_2026 = [
    ("Saturday", "08:30", "College of Business"),
    ("Saturday", "12:30", "College of Science and Mathematics"),
    ("Saturday", "16:30", "College of Liberal Arts"),
    ("Sunday", "08:30", "College of Agriculture"),
    ("Sunday", "12:30", "College of Architecture"),
    ("Sunday", "16:30", "College of Engineering"),
]


@dataclass
class Finding:
    day: str
    hour: int
    ceremony: str
    wait: int
    cashiers: int
    drivers: list[str]
    tasks: list[dict] = field(default_factory=list)


def load_pos(path: Path = DATA) -> list[dict]:
    with open(path, newline="", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    for r in rows:
        r["Hour"] = int(r["Time"].split(":")[0])
        for k in ("Drip_Coffee", "Cold_Brew", "Extra_Espresso", "Alt_Milk_Oz", "Pastries",
                  "Cashiers_Working", "Wait_Time_Minutes"):
            r[k] = int(r[k])
    return rows


def rush_hour(start_hhmm: str) -> int:
    h, m = map(int, start_hhmm.split(":"))
    return round((h * 60 + m + CEREMONY_TO_RUSH_MIN) / 60)


def diagnose(rows: list[dict] | None = None, schedule=SCHEDULE_2026) -> list[Finding]:
    rows = rows if rows is not None else load_pos()
    by_slot = {(r["Day"], r["Hour"]): r for r in rows}
    findings = []
    for day, start, ceremony in schedule:
        hour = rush_hour(start)
        r = by_slot.get((day, hour))
        if not r or r["Wait_Time_Minutes"] <= WAIT_THRESHOLD_MIN:
            continue
        drivers = []
        if r["Cold_Brew"] + r["Extra_Espresso"] >= COMPLEX_SPIKE_ITEMS:
            drivers.append("cold_brew_espresso")
        if r["Alt_Milk_Oz"] >= ALT_MILK_SPIKE_OZ:
            drivers.append("alt_milk")
        f = Finding(day, hour, ceremony, r["Wait_Time_Minutes"], r["Cashiers_Working"], drivers)
        window = f"{day} {hour - 1:02d}:30-{hour + 1:02d}:00"
        if r["Cashiers_Working"] < 2:
            f.tasks.append({"task": f"Schedule an additional cashier for {window}", "category": "Staffing"})
        elif drivers:
            f.tasks.append({"task": f"Schedule a Support Barista for {window}", "category": "Staffing"})
        if "alt_milk" in drivers:
            f.tasks.append({"task": f"Pre-stage extra alt-milk cartons before {day} {hour - 1:02d}:30",
                            "category": "Inventory"})
        if "cold_brew_espresso" in drivers:
            f.tasks.append({"task": f"Double the cold-brew batch and stock extra espresso beans for {window}",
                            "category": "Inventory"})
        findings.append(f)
    return findings


if __name__ == "__main__":
    for f in diagnose():
        print(f"{f.day} {f.hour}:00  {f.ceremony:<36} wait={f.wait}m cashiers={f.cashiers} drivers={f.drivers}")
        for t in f.tasks:
            print(f"   - [{t['category']}] {t['task']}")
