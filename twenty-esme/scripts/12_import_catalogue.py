#!/usr/bin/env python3
"""Importe / met à jour le catalogue 2027 (config/catalogue_2027.csv) dans l'objet Formations.

Rapprochement par code : relancer met à jour les fiches existantes, sans doublon.
Source : « Tarifs 2027 ESME Executive Education » du 17/12/2026 (52 formations actives)
et catalogue 2027 (domaines).
"""
from __future__ import annotations

import csv
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from lib.twenty import ROOT, Twenty  # noqa: E402


def eur(v: str) -> dict | None:
    return {"amountMicros": int(float(v) * 1_000_000), "currencyCode": "EUR"} if v else None


def main() -> int:
    tw = Twenty()
    existing = {f.get("code"): f["id"] for f in tw.list_records("formations")}
    rows = list(csv.DictReader((ROOT / "config" / "catalogue_2027.csv").open(encoding="utf-8"), delimiter=";"))
    for r in rows:
        jours = float(r["jours"])
        inter = bool(r["tarif_inter"])
        rec = {
            "name": r["intitule"],
            "code": r["code"],
            "domaine": r["domaine"],
            "typeFormation": "CATALOGUE_INTER" if inter else "CATALOGUE_INTRA",
            "niveauOffre": r["niveau"] or None,
            "dureeJours": jours,
            "dureeHeures": jours * 7,
            "tarifIntra": eur(r["tarif_intra"]),
            "prixInter": eur(r["tarif_inter"]),
            "ouvertInter": inter,
            "seuilRentabiliteInter": int(r["seuil_rentabilite"]) if r["seuil_rentabilite"] else None,
            "seuilOuvertureInter": int(r["seuil_ouverture"]) if r["seuil_ouverture"] else None,
            "coutMaxFormateurJour": eur(r["cout_max_formateur"]),
        }
        if r["code"] in existing:
            tw.patch(f"/rest/formations/{existing[r['code']]}", rec)
            print(f"~ {r['code']}")
        else:
            tw.post("/rest/formations", rec)
            print(f"+ {r['code']}")
    print(f"{len(rows)} formations traitées.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
