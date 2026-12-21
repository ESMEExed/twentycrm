"""Importe le calendrier des sessions inter (config/sessions_inter_2027.csv).

Nom de session = « CODE – Ville – JJ/MM/AAAA » (+ créneau si demi-journée) : c'est la clé
d'unicité, le script peut être relancé sans créer de doublon. Les sessions d'une formation
absente du catalogue Twenty sont signalées et ignorées.
"""
import argparse
import csv
import sys
from pathlib import Path

from lib.twenty import Twenty

CSV = Path(__file__).resolve().parent.parent / "config" / "sessions_inter_2027.csv"
CRENEAU = {"MATIN": " (matin)", "APRES_MIDI": " (après-midi)", "JOURNEE": ""}


def nom(r: dict) -> str:
    j = r["debut"]
    return f"{r['code']} – {r['ville']} – {j[8:]}/{j[5:7]}/{j[:4]}{CRENEAU[r['creneau']]}"


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()
    tw = Twenty()
    formations = {f["code"]: f["id"] for f in tw.list_records("formations")}
    existantes = {s["name"] for s in tw.list_records("sessionsFormation")}
    crees = ignorees = deja = 0
    with open(CSV, encoding="utf-8") as fh:
        for r in csv.DictReader(fh, delimiter=";"):
            n = nom(r)
            if r["code"] not in formations:
                print(f"! {n} : formation {r['code']} absente du catalogue Twenty, ignorée")
                ignorees += 1
                continue
            if n in existantes:
                deja += 1
                continue
            etat = r["etat"] + (f" — dates : {r['note_dates']}" if r["note_dates"] else "")
            if not a.dry_run:
                tw.post("/rest/sessionsFormation", {
                    "name": n,
                    "formationId": formations[r["code"]],
                    "dateDebut": r["debut"],
                    "dateFin": r["fin"],
                    "lieu": r["ville"].upper(),
                    "creneau": r["creneau"],
                    "formateur": r["formateur"] or None,
                    "datesRepli": r["dates_repli"] or None,
                    "etatProgrammation": etat,
                    "placesMax": 12,
                    "statut": "PLANIFIEE",
                })
            crees += 1
    print(f"{crees} session(s) {'à créer' if a.dry_run else 'créée(s)'}, {deja} déjà présente(s), {ignorees} ignorée(s).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
