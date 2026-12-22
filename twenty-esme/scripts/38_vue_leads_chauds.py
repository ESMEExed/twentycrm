#!/usr/bin/env python3
"""Vue « Leads chauds » : opportunités dont la température est Chaud, dernier clic en haut,
dans le dossier de menu « Pipelines » (relançable sans doublon).
Usage : python3 scripts/38_vue_leads_chauds.py"""
from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from lib.metadata import Metadata  # noqa: E402
from lib.twenty import Twenty  # noqa: E402

NOM = "Leads chauds"
COLONNES = ["name", "temperature", "scoreInteret", "dateDernierClic", "pointOfContact", "company",
            "dispositif", "etapeInter", "etapeIntra", "etapePoei", "owner", "amount"]


def gql(tw: Twenty, q: str, v: dict | None = None) -> dict:
    return tw.graphql(q, v or {}, metadata=True)


def main() -> int:
    tw = Twenty()
    m = Metadata(tw)
    opp = m.obj("opportunity")
    fid = {f["name"]: f["id"] for f in opp["fields"]}
    vues = {v["name"]: v for v in gql(tw, "query($id:String!){ getViews(objectMetadataId:$id){ id name } }",
                                       {"id": opp["id"]})["getViews"]}
    if NOM in vues:
        view_id = vues[NOM]["id"]
    else:
        view_id = gql(tw, "mutation($i:CreateViewInput!){ createView(input:$i){ id } }", {"i": {
            "name": NOM, "objectMetadataId": opp["id"], "type": "TABLE", "icon": "IconFlame", "position": 5}})["createView"]["id"]
        gql(tw, "mutation($i:CreateViewFilterInput!){ createViewFilter(input:$i){ id } }", {"i": {
            "viewId": view_id, "fieldMetadataId": fid["temperature"], "operand": "IS", "value": json.dumps(["CHAUD"])}})
        gql(tw, "mutation($i:CreateViewSortInput!){ createViewSort(input:$i){ id } }", {"i": {
            "viewId": view_id, "fieldMetadataId": fid["dateDernierClic"], "direction": "DESC"}})
        m.log.append(f"+ vue {NOM}")
    existants = {vf["fieldMetadataId"] for vf in gql(
        tw, "query($id:String!){ getViewFields(viewId:$id){ fieldMetadataId } }", {"id": view_id})["getViewFields"]}
    for i, nom in enumerate(COLONNES):
        if nom in fid and fid[nom] not in existants:
            gql(tw, "mutation($i:CreateViewFieldInput!){ createViewField(input:$i){ id } }", {"i": {
                "viewId": view_id, "fieldMetadataId": fid[nom], "position": i, "isVisible": True}})
    nav = gql(tw, "{ navigationMenuItems { id type name viewId } }")["navigationMenuItems"]
    if not any(n.get("viewId") == view_id for n in nav):
        dossier = next(n for n in nav if n["type"] == "FOLDER" and n["name"] == "Pipelines")
        gql(tw, "mutation($i:CreateNavigationMenuItemInput!){ createNavigationMenuItem(input:$i){ id } }",
            {"i": {"type": "VIEW", "viewId": view_id, "parentId": dossier["id"], "position": -1}})
        m.log.append(f"+ menu {NOM} (dossier Pipelines)")
    print("\n".join(m.log) or "déjà en place")
    return 0


if __name__ == "__main__":
    sys.exit(main())
