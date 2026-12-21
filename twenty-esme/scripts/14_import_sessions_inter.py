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


def fr(iso: str, annee: bool = True) -> str:
    return f"{iso[8:]}/{iso[5:7]}" + (f"/{iso[:4]}" if annee else "")


def nom(r: dict) -> str:
    """« HT 300 – Paris – du 31/05 au 03/06/2027 » ou « IA 300 – Lyon – le 07/01/2027 (matin) »."""
    d, f = r["debut"], r["fin"]
    dates = f"le {fr(d)}" if d == f else f"du {fr(d, d[:4] != f[:4])} au {fr(f)}"
    return f"{r['code']} – {r['ville']} – {dates}{CRENEAU[r['creneau']]}"


def ancien_nom(r: dict) -> str:
    """Format de la première importation (date de début seule), pour renommer sans doublon."""
    return f"{r['code']} – {r['ville']} – {fr(r['debut'])}{CRENEAU[r['creneau']]}"


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()
    tw = Twenty()
    formations = {f["code"]: f["id"] for f in tw.list_records("formations")}
    existantes = {s["name"]: s["id"] for s in tw.list_records("sessionsFormation")}
    crees = ignorees = deja = renommees = 0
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
            if ancien_nom(r) in existantes:
                if not a.dry_run:
                    tw.patch(f"/rest/sessionsFormation/{existantes[ancien_nom(r)]}", {"name": n})
                renommees += 1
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
    print(f"{crees} session(s) {'à créer' if a.dry_run else 'créée(s)'}, {renommees} renommée(s), {deja} déjà présente(s), {ignorees} ignorée(s).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
