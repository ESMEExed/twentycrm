#!/usr/bin/env python3
"""Suivi des clics dans les mails automatiques et « température » du lead (idempotent).
Usage : python3 scripts/37_champs_clics.py"""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from lib.metadata import Metadata, opts  # noqa: E402
from lib.twenty import Twenty  # noqa: E402


def main() -> int:
    m = Metadata(Twenty())
    e = "envoiMail"
    m.ensure_field(e, "nbClics", "NUMBER", "Clics", icon="IconPointer",
                   description="Nombre de clics sur les liens du mail (hors robots de sécurité)")
    m.ensure_field(e, "dateDernierClic", "DATE_TIME", "Dernier clic", icon="IconClick")
    m.ensure_field(e, "liensCliques", "TEXT", "Liens cliqués", icon="IconLink")
    o = "opportunity"
    m.ensure_field(o, "temperature", "SELECT", "Température du lead", icon="IconFlame",
                   description="Calculée à partir des clics dans les mails des 14 derniers jours",
                   options=opts(("FROID", "Froid"), ("TIEDE", "Tiède"), ("CHAUD", "Chaud")))
    m.ensure_field(o, "scoreInteret", "NUMBER", "Score d'intérêt (14 j)", icon="IconChartBar",
                   description="Points des clics des 14 derniers jours : RDV 5, simulateur 3, programme 2, catalogue 1")
    m.ensure_field(o, "dateDernierClic", "DATE_TIME", "Dernier clic dans un mail", icon="IconClick")
    print("\n".join(m.log))
    return 0


if __name__ == "__main__":
    sys.exit(main())
