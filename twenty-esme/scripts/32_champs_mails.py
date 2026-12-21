#!/usr/bin/env python3
"""Champs utilisés par les mails automatiques (idempotent, ne supprime rien).

- Formation : lien du programme (page web) et fiche programme (PDF), joints ou cités dans les mails.
- Conseiller : fonction affichée dans la signature (« Conseillère formation » / « Conseiller formation »),
  téléphone.
Usage : python3 scripts/32_champs_mails.py
"""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from lib.metadata import Metadata  # noqa: E402
from lib.twenty import Twenty  # noqa: E402


def main() -> int:
    m = Metadata(Twenty())
    m.ensure_field("formation", "lienProgramme", "LINKS", "Lien du programme", icon="IconLink",
                   description="Page web du programme : citée dans les mails")
    m.ensure_field("formation", "ficheProgramme", "FILES", "Fiche programme (PDF)", icon="IconFileTypePdf",
                   description="PDF du programme : joint aux mails quand il n'y a pas de lien",
                   settings={"maxNumberOfValues": 1})
    m.ensure_field("conseiller", "fonction", "TEXT", "Fonction (signature des mails)", icon="IconId",
                   description="Ex. Conseillère formation")
    m.ensure_field("conseiller", "telephone", "PHONES", "Téléphone", icon="IconPhone")
    print("\n".join(m.log))
    return 0


if __name__ == "__main__":
    sys.exit(main())
