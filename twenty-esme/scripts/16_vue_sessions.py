"""Colonnes de la liste « Sessions » : dates de début et de fin en premier (relançable).

Les colonnes techniques (création, modification) sont masquées, pas supprimées.
"""
import sys

from lib.twenty import Twenty

ORDRE = ["name", "formation", "typeSession", "dateDebut", "dateFin", "creneau", "lieu", "statut",
         "dateLimiteConfirmation", "placesMax", "inscrits", "placesRestantes", "formateur",
         "etatProgrammation", "datesRepli", "salle", "affaires", "participations", "lignesFormation"]
MASQUER = ["createdAt", "createdBy", "updatedAt", "updatedBy", "donneeTest"]


def main() -> int:
    tw = Twenty()
    r = tw.get("/rest/metadata/objects")
    objs = r["data"] if isinstance(r.get("data"), list) else r["data"]["objects"]
    obj = next(o for o in objs if o["nameSingular"] == "sessionFormation")
    fid = {f["name"]: f["id"] for f in obj["fields"]}
    vues = tw.graphql("query{ getViews{ id name type objectMetadataId viewFields{ id fieldMetadataId isVisible position } } }",
                      metadata=True)["getViews"]
    vues = [v for v in vues if v["objectMetadataId"] == obj["id"] and v["type"] == "TABLE"]
    vue = max(vues, key=lambda v: len(v["viewFields"]))  # la liste principale
    par_champ = {vf["fieldMetadataId"]: vf for vf in vue["viewFields"]}
    n = 0
    for pos, nom in enumerate(ORDRE):
        if nom not in fid:
            continue
        vf = par_champ.get(fid[nom])
        if not vf:
            tw.graphql("mutation($i:CreateViewFieldInput!){ createViewField(input:$i){ id } }",
                       {"i": {"viewId": vue["id"], "fieldMetadataId": fid[nom], "position": pos, "isVisible": True}},
                       metadata=True)
            n += 1
        elif vf["position"] != pos or not vf["isVisible"]:
            tw.graphql("mutation($i:UpdateViewFieldInput!){ updateViewField(input:$i){ id } }",
                       {"i": {"id": vf["id"], "update": {"position": pos, "isVisible": True}}}, metadata=True)
            n += 1
    for pos, nom in enumerate(MASQUER, start=100):
        vf = par_champ.get(fid.get(nom, ""))
        if vf and vf["isVisible"]:
            tw.graphql("mutation($i:UpdateViewFieldInput!){ updateViewField(input:$i){ id } }",
                       {"i": {"id": vf["id"], "update": {"position": pos, "isVisible": False}}}, metadata=True)
            n += 1
    print(f"Vue « {vue['name']} » : {n} colonne(s) mise(s) à jour.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
