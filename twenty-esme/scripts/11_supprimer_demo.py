#!/usr/bin/env python3
"""Supprime UNIQUEMENT les données de démonstration fournies par Twenty (accord du 21/12/2026).

Suppression « douce » : les fiches vont dans la corbeille de Twenty et restent restaurables.
La liste est figée par nom : toute autre fiche est ignorée.
Usage : python3 scripts/11_supprimer_demo.py [--dry-run]
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from lib.twenty import Twenty  # noqa: E402

DEMO = {
    "companies": ("name", {"Notion", "Stripe", "Figma", "Airbnb", "Anthropic"}),
    "people": ("name", {"Ivan Zhao", "Dario Amodei", "Brian Chesky", "Dylan Field", "Patrick Collison"}),
    "opportunities": ("name", {"API Integration Deal", "Workspace Expansion", "Platform Migration",
                               "Design Partnership", "Enterprise Plan Upgrade", "AI Model Training"}),
    "dashboards": ("title", {"My First Dashboard"}),
}


def label(rec: dict, key: str) -> str:
    v = rec.get(key)
    if isinstance(v, dict):  # FULL_NAME
        return f"{v.get('firstName', '')} {v.get('lastName', '')}".strip()
    return v or ""


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()
    tw = Twenty()
    for plural, (key, names) in DEMO.items():
        for rec in tw.list_records(plural):
            name = label(rec, key)
            if name not in names:
                continue
            print(f"{'[simulation] ' if args.dry_run else ''}suppression {plural} : {name}")
            if not args.dry_run:
                tw.delete(f"/rest/{plural}/{rec['id']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
