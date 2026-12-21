"""Génère app/src/data/idcc-opco.ts à partir de la table officielle IDCC → OPCO (France compétences).

Source : data.gouv.fr, jeu « Table IDCC-OPCO » (fichier table_nico_AAAA-MM-JJ.csv, Licence Ouverte 2.0).
On retient l'« OPCO PROPRIETAIRE » (métropole). Les conventions rattachées à deux OPCO
(« AKTO et OCAPIAT ») ou sans OPCO sont laissées de côté : le CRM affichera « À vérifier ».

Usage : python3 scripts/17_table_idcc_opco.py   (puis twenty app apply)
Relançable : réécrit le fichier à l'identique si la source n'a pas changé.
"""
import csv
import io
import sys
from datetime import date
from pathlib import Path

import requests

URL = "https://www.data.gouv.fr/api/1/datasets/r/494d8aad-b2f2-47c5-b91d-6573180a329b"
SORTIE = Path(__file__).resolve().parents[1] / "app" / "src" / "data" / "idcc-opco.ts"
CODES = {
    "AKTO": "AKTO",
    "ATLAS": "ATLAS",
    "CONSTRUCTYS": "CONSTRUCTYS",
    "OPCO2I": "OPCO_2I",
    "OPCO EP": "OPCO_EP",
    "L'OPCOMMERCE": "OPCOMMERCE",
    "UNIFORMATION COHESION SOCIALE": "UNIFORMATION",
    "AFDAS": "AFDAS",
    "OCAPIAT": "OCAPIAT",
    "OPCO MOBILITES": "OPCO_MOBILITES",
    "OPCO SANTE": "OPCO_SANTE",
}


def main() -> int:
    r = requests.get(URL, timeout=60)
    r.raise_for_status()
    nom_fichier = r.url.rsplit("/", 1)[-1]
    lignes = list(csv.DictReader(io.StringIO(r.content.decode("latin-1")), delimiter=";"))
    table, ignorees = {}, 0
    for l in lignes:
        code = CODES.get(l["OPCO PROPRIETAIRE"].strip())
        if code:
            table[l["IDCC"].strip().zfill(4)] = code
        else:
            ignorees += 1
    corps = ",\n".join(f"  '{k}': '{v}'" for k, v in sorted(table.items()))
    SORTIE.write_text(
        "// Correspondance convention collective (IDCC) → OPCO propriétaire (métropole).\n"
        f"// Source : France compétences, table IDCC-OPCO ({nom_fichier}), data.gouv.fr, Licence Ouverte 2.0.\n"
        f"// Générée le {date.today():%d/%m/%Y} par scripts/17_table_idcc_opco.py : ne pas modifier à la main.\n"
        "// Absentes : conventions à deux OPCO (« AKTO et OCAPIAT ») ou sans OPCO → « À vérifier ».\n"
        f"export const TABLE_IDCC_OPCO: Record<string, string> = {{\n{corps},\n}};\n",
        encoding="utf-8",
    )
    print(f"{len(table)} conventions écrites dans {SORTIE.name}, {ignorees} laissée(s) « À vérifier » ({nom_fichier}).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
