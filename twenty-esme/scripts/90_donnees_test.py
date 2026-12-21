#!/usr/bin/env python3
"""Jeu de données fictives tagué « Donnée de test » (idempotent par nom).

Une affaire TEST par pipeline, pour vérifier les Kanban. Enrichi en phase 6.
Suppression : uniquement après validation, par filtre donneeTest = vrai.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from lib.twenty import ROOT, Twenty  # noqa: E402

CONFIG = json.loads((ROOT / "config" / "pipelines.json").read_text(encoding="utf-8"))


def main() -> int:
    tw = Twenty()
    existing = {o["name"] for o in tw.list_records("opportunities")}
    for disp, cfg in CONFIG.items():
        if disp.startswith("_"):
            continue
        name = f"TEST – {cfg['vue'].replace('Pipeline ', '')}"
        if name in existing:
            print(f"= {name}")
            continue
        tw.post("/rest/opportunities", {
            "name": name, "dispositif": disp, cfg["champ"]: cfg["etapes"][0][0],
            "phaseGlobale": "PROSPECTION", "donneeTest": True,
            "typeClientPayeur": "PARTICULIER" if disp == "RECONVERSION_VAE" else "ENTREPRISE",
            "amount": {"amountMicros": 1_000_000_000, "currencyCode": "EUR"},
        })
        print(f"+ {name}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
