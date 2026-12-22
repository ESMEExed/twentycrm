#!/usr/bin/env python3
"""Champs du rendez-vous sur l'opportunité, repris dans les mails « RDV planifié » (idempotent).
Usage : python3 scripts/36_champs_rdv.py"""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from lib.metadata import Metadata, opts  # noqa: E402
from lib.twenty import Twenty  # noqa: E402


def main() -> int:
    m = Metadata(Twenty())
    o = "opportunity"
    m.ensure_field(o, "dateRdv", "DATE_TIME", "Date et heure du RDV", icon="IconCalendarTime",
                   description="Reprise dans le mail de confirmation du rendez-vous")
    m.ensure_field(o, "modeRdv", "SELECT", "Type de RDV", icon="IconCalendarEvent",
                   options=opts(("TELEPHONE", "Téléphone"), ("VISIO", "Visio"), ("PRESENTIEL", "Présentiel")))
    m.ensure_field(o, "lienVisio", "LINKS", "Lien de connexion (visio)", icon="IconVideo",
                   description="Lien Teams ou autre, envoyé dans le mail de confirmation")
    m.ensure_field(o, "lieuRdv", "TEXT", "Adresse du RDV (présentiel)", icon="IconMapPin")
    print("\n".join(m.log))
    return 0


if __name__ == "__main__":
    sys.exit(main())
