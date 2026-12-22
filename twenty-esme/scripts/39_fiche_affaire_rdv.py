#!/usr/bin/env python3
"""Fiche opportunité : champs du RDV (date, type, lien Teams, adresse) puis température et clics, remontés juste après le dispositif (relançable).
Usage : python3 scripts/39_fiche_affaire_rdv.py"""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from lib.metadata import Metadata  # noqa: E402
from lib.twenty import Twenty  # noqa: E402

CHAMPS = ["dateRdv", "modeRdv", "lienVisio", "lieuRdv", "temperature", "scoreInteret", "dateDernierClic"]


def main() -> int:
    tw = Twenty()
    opp = Metadata(tw).obj("opportunity")
    fid = {f["name"]: f["id"] for f in opp["fields"]}
    vues = tw.graphql("query($id:String!){ getViews(objectMetadataId:$id){ id type } }", {"id": opp["id"]},
                      metadata=True)["getViews"]
    vue = next(v for v in vues if v["type"] == "FIELDS_WIDGET")
    vfs = {v["fieldMetadataId"]: v for v in tw.graphql(
        "query($id:String!){ getViewFields(viewId:$id){ id fieldMetadataId position } }", {"id": vue["id"]},
        metadata=True)["getViewFields"]}
    base = vfs[fid["dispositif"]]["position"]
    n = 0
    for i, nom in enumerate(CHAMPS, start=1):
        vf = vfs.get(fid[nom])
        pos = base + i / 100
        if vf and vf["position"] != pos:
            tw.graphql("mutation($i:UpdateViewFieldInput!){ updateViewField(input:$i){ id } }",
                       {"i": {"id": vf["id"], "update": {"position": pos, "isVisible": True}}}, metadata=True)
            n += 1
    print(f"{n} champ(s) RDV déplacé(s) sur la fiche opportunité")
    return 0


if __name__ == "__main__":
    sys.exit(main())
