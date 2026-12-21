#!/usr/bin/env python3
"""Range les fiches programme (PDF) dans le champ « Fiche programme (PDF) » de chaque Formation.

Source : dossier programmes/ (un fichier par formation, nommé d'après le code : HT-300.pdf).
Idempotent : une formation qui a déjà un fichier du même nom n'est pas modifiée.
Usage : python3 scripts/33_fiches_programme.py [--un CODE]
"""
from __future__ import annotations

import sys
from pathlib import Path

import requests

sys.path.insert(0, str(Path(__file__).resolve().parent))
from lib.metadata import Metadata  # noqa: E402
from lib.twenty import ROOT, Twenty  # noqa: E402

DOSSIER = ROOT / "programmes"
# Copie publique des mêmes PDF sur le site du catalogue (dépôt Catalogue_Inter_2027, dossier programmes/)
URL_PUBLIQUE = "https://esmeexed.github.io/Catalogue_Inter_2027/programmes/{fichier}"


def main() -> int:
    tw = Twenty()
    champ = Metadata(tw).field("formation", "ficheProgramme")
    formations = {f["code"]: f for f in tw.list_records("formations") if f.get("code")}
    seul = sys.argv[2] if len(sys.argv) > 2 and sys.argv[1] == "--un" else None
    ajoutes = inchanges = 0
    for pdf in sorted(DOSSIER.glob("*.pdf")):
        code = pdf.stem.replace("-", " ")
        if seul and code != seul:
            continue
        f = formations.get(code)
        if not f:
            print(f"! {code} : formation introuvable dans Twenty")
            continue
        # Lien public (permanent) : utilisé dans les mails, le nom de la formation devient cliquable
        url = URL_PUBLIQUE.format(fichier=pdf.name)
        if (f.get("lienProgramme") or {}).get("primaryLinkUrl") != url:
            tw.patch(f"/rest/formations/{f['id']}", {"lienProgramme": {
                "primaryLinkUrl": url, "primaryLinkLabel": f"Programme {code}", "secondaryLinks": []}})
            print(f"~ lien {code}")
        nom = f"Programme {code}.pdf"
        if any((x or {}).get("label") == nom for x in (f.get("ficheProgramme") or [])):
            inchanges += 1
            continue
        data = pdf.read_bytes()
        cible = tw.graphql(
            "mutation($n:String!,$s:Float!,$f:String!){ createFileUpload(filename:$n,size:$s,fileFolder:FilesField,"
            "fieldMetadataId:$f){ fileId uploadUrl contentType } }",
            {"n": nom, "s": len(data), "f": champ["id"]}, metadata=True)["createFileUpload"]
        r = requests.put(cible["uploadUrl"], data=data, headers={"Content-Type": cible["contentType"]}, timeout=120)
        r.raise_for_status()
        tw.graphql("mutation($i:String!){ completeFileUpload(fileId:$i){ id } }", {"i": cible["fileId"]}, metadata=True)
        tw.patch(f"/rest/formations/{f['id']}", {"ficheProgramme": [{"fileId": cible["fileId"], "label": nom}]})
        ajoutes += 1
        print(f"+ {code}")
    print(f"{ajoutes} fiche(s) ajoutée(s), {inchanges} déjà en place")
    return 0


if __name__ == "__main__":
    sys.exit(main())
