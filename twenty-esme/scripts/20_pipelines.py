#!/usr/bin/env python3
"""Phase 2 : les 5 pipelines (idempotent).

Pour chaque dispositif de config/pipelines.json :
  1. champ d'étape (SELECT) sur les Affaires ;
  2. vue Kanban « Pipeline X » filtrée sur le dispositif, groupée sur l'étape, total des montants ;
  3. entrée de menu dans le dossier « Pipelines ».
Ajoute aussi au menu les objets créés en phase 1.
Usage : python3 scripts/20_pipelines.py
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from lib.metadata import Metadata  # noqa: E402
from lib.twenty import ROOT, Twenty  # noqa: E402

CONFIG = json.loads((ROOT / "config" / "pipelines.json").read_text(encoding="utf-8"))
COLOR = {"PROSPECTION": "sky", "PROPOSITION": "purple", "GAGNE": "green", "EN_FORMATION": "turquoise",
         "TERMINE": "blue", "FACTURE": "gray", "PERDU": "red"}
CARD_FIELDS = ["name", "amount", "company", "pointOfContact", "owner", "closeDate", "formation", "financement"]
NEW_OBJECTS = ["formation", "sessionFormation", "participation", "offreEmploi", "conseiller", "parametre",
               "ligneFormation", "candidature"]


def gql(tw: Twenty, q: str, v: dict | None = None) -> dict:
    return tw.graphql(q, v or {}, metadata=True)


def main() -> int:
    tw = Twenty()
    m = Metadata(tw)
    opp = m.obj("opportunity")

    # 1. Champs d'étape
    for disp, cfg in CONFIG.items():
        if disp.startswith("_"):
            continue
        options = [{"value": v, "label": l, "position": i, "color": COLOR[ph]} for i, (v, l, ph) in enumerate(cfg["etapes"])]
        m.ensure_field("opportunity", cfg["champ"], "SELECT", cfg["libelleChamp"], options=options,
                       icon=cfg["icone"], description=f"Étape du pipeline {disp}")
        # Champ déjà existant : ajoute les nouvelles étapes et met à jour les libellés (sans rien retirer)
        m.ensure_options("opportunity", cfg["champ"], [(v, l) for v, l, _ in cfg["etapes"]],
                         colors={v: COLOR[ph] for v, _, ph in cfg["etapes"]})
    m.refresh()
    fid = {f["name"]: f["id"] for f in m.obj("opportunity")["fields"]}

    views = {v["name"]: v for v in gql(tw, "query($id:String!){ getViews(objectMetadataId:$id){ id name } }",
                                       {"id": opp["id"]})["getViews"]}
    nav = gql(tw, "{ navigationMenuItems { id type name viewId targetObjectMetadataId parentId position } }")["navigationMenuItems"]
    workspace_section = next(n for n in nav if n["type"] == "SECTION" and n["name"] == "Workspace")

    folder = next((n for n in nav if n["type"] == "FOLDER" and n["name"] == "Pipelines"), None)
    if not folder:
        folder = gql(tw, "mutation($i:CreateNavigationMenuItemInput!){ createNavigationMenuItem(input:$i){ id } }",
                     {"i": {"type": "FOLDER", "name": "Pipelines", "icon": "IconLayoutKanban",
                            "parentId": workspace_section["id"], "position": -10}})["createNavigationMenuItem"]
        m.log.append("+ dossier de menu Pipelines")

    # 2. Vues Kanban
    for pos, (disp, cfg) in enumerate((k, v) for k, v in CONFIG.items() if not k.startswith("_")):
        name = cfg["vue"]
        if name in views:
            m.log.append(f"= vue {name} existe")
            view_id = views[name]["id"]
        else:
            view_id = gql(tw, "mutation($i:CreateViewInput!){ createView(input:$i){ id } }", {"i": {
                "name": name, "objectMetadataId": opp["id"], "type": "KANBAN", "icon": cfg["icone"],
                "position": 10 + pos, "mainGroupByFieldMetadataId": fid[cfg["champ"]],
                "kanbanAggregateOperation": "SUM", "kanbanAggregateOperationFieldMetadataId": fid["amount"],
                "shouldHideEmptyGroups": False}})["createView"]["id"]
            gql(tw, "mutation($i:CreateViewFilterInput!){ createViewFilter(input:$i){ id } }", {"i": {
                "viewId": view_id, "fieldMetadataId": fid["dispositif"], "operand": "IS",
                "value": json.dumps([disp])}})
            # Les colonnes (une par étape) sont créées automatiquement par Twenty avec la vue :
            # ne pas les recréer, sinon chaque étape apparaît deux fois.
            for i, fname in enumerate(CARD_FIELDS):
                if fname in fid:
                    gql(tw, "mutation($i:CreateViewFieldInput!){ createViewField(input:$i){ id } }", {"i": {
                        "viewId": view_id, "fieldMetadataId": fid[fname], "position": i, "isVisible": True}})
            m.log.append(f"+ vue {name}")
        # Colonnes du Kanban dans l'ordre des étapes (une étape ajoutée arrive sinon en dernier)
        ordre = {v: i for i, (v, _, _) in enumerate(cfg["etapes"])}
        groupes = gql(tw, "query($id:String!){ getViewGroups(viewId:$id){ id fieldValue position } }",
                      {"id": view_id})["getViewGroups"]
        for g in groupes:
            voulu = ordre.get(g["fieldValue"], len(ordre))
            if g["position"] != voulu:
                gql(tw, "mutation($i:UpdateViewGroupInput!){ updateViewGroup(input:$i){ id } }",
                    {"i": {"id": g["id"], "update": {"position": voulu}}})
                m.log.append(f"~ colonne {name} : {g['fieldValue'] or '(vide)'} -> {voulu}")
        if not any(n["type"] == "VIEW" and n["viewId"] == view_id for n in nav):
            gql(tw, "mutation($i:CreateNavigationMenuItemInput!){ createNavigationMenuItem(input:$i){ id } }",
                {"i": {"type": "VIEW", "viewId": view_id, "parentId": folder["id"], "position": pos}})
            m.log.append(f"+ menu {name}")

    # 3. Objets de la phase 1 dans le menu
    for i, obj in enumerate(NEW_OBJECTS):
        oid = m.obj(obj)["id"]
        if not any(n["type"] == "OBJECT" and n["targetObjectMetadataId"] == oid for n in nav):
            gql(tw, "mutation($i:CreateNavigationMenuItemInput!){ createNavigationMenuItem(input:$i){ id } }",
                {"i": {"type": "OBJECT", "targetObjectMetadataId": oid, "parentId": workspace_section["id"],
                       "position": 20 + i}})
            m.log.append(f"+ menu objet {obj}")

    print("\n".join(m.log))
    return 0


if __name__ == "__main__":
    sys.exit(main())
