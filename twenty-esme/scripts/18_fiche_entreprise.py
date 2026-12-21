"""Fiche, liste et formulaire de création « Entreprise » : seulement les champs demandés (relançable).

Champs affichés, dans cet ordre : SIRET, secteur (NAF), OPCO, effectif, année de l'effectif,
taille pour le financement, adresse, plus « Ne pas prospecter » (règle RGPD de l'équipe).
La raison sociale est le titre de la fiche.

Les autres champs sont MASQUÉS, jamais supprimés : leurs données restent dans le CRM et
peuvent être réaffichées (bouton « champs masqués » de la fiche, ou en relançant ce script
avec d'autres listes). Les contacts et les affaires restent affichés sous les champs.
"""
import sys

from lib.twenty import Twenty

FICHE = ["siret", "secteur", "opco", "effectifInsee", "anneeEffectif", "tailleFinancement", "address",
         "nePasProspecter"]
LISTE = ["name", "siret", "secteur", "opco", "effectifInsee", "anneeEffectif", "tailleFinancement", "address",
         "people"]
CREATION = ["name", "siret", "secteur", "opco", "effectifInsee", "anneeEffectif", "tailleFinancement", "address"]
TITRES_WIDGETS = {"people": "Contacts", "opportunities": "Affaires"}


def gql(tw, q, v=None):
    return tw.graphql(q, v or {}, metadata=True)


def maj_view_field(tw, vf, pos, visible):
    if vf["position"] == pos and vf["isVisible"] == visible:
        return 0
    gql(tw, "mutation($i:UpdateViewFieldInput!){ updateViewField(input:$i){ id } }",
        {"i": {"id": vf["id"], "update": {"position": pos, "isVisible": visible}}})
    return 1


def main() -> int:
    tw = Twenty()
    r = tw.get("/rest/metadata/objects")
    objs = r["data"] if isinstance(r.get("data"), list) else r["data"]["objects"]
    obj = next(o for o in objs if o["nameSingular"] == "company")
    fid = {f["name"]: f["id"] for f in obj["fields"]}
    nom_de = {v: k for k, v in fid.items()}
    n = 0

    layouts = gql(tw, """query($o:String){ getPageLayouts(objectMetadataId:$o){ id type tabs{ id widgets{ id title type
        isActive position{ ... on PageLayoutWidgetVerticalListPosition{ index } }
        configuration{ ... on FieldsConfiguration{ viewId } ... on FieldConfiguration{ fieldMetadataId }
                       ... on FormFieldConfiguration{ fieldMetadataId } } } } } }""", {"o": obj["id"]})["getPageLayouts"]

    # 1. Fiche : bloc « Champs » ----------------------------------------------------------
    page = next(p for p in layouts if p["type"] == "RECORD_PAGE")
    widgets = [w for t in page["tabs"] for w in t["widgets"]]
    vue_id = next(w["configuration"]["viewId"] for w in widgets if w["type"] == "FIELDS")
    vue = gql(tw, """query($id:String!){ getView(id:$id){ viewFields{ id fieldMetadataId isVisible position viewFieldGroupId }
        viewFieldGroups{ id name position isVisible } } }""", {"id": vue_id})["getView"]
    groupes = sorted(vue["viewFieldGroups"], key=lambda g: g["position"])
    principal = groupes[0]
    for g in groupes:
        voulu = {"name": "Entreprise", "isVisible": True} if g is principal else {"isVisible": False}
        if any(g[k] != val for k, val in voulu.items()):
            gql(tw, "mutation($i:UpdateViewFieldGroupInput!){ updateViewFieldGroup(input:$i){ id } }",
                {"i": {"id": g["id"], "update": voulu}})
            n += 1
    par_champ = {vf["fieldMetadataId"]: vf for vf in vue["viewFields"]}
    for pos, nom in enumerate(FICHE):
        vf = par_champ.get(fid[nom])
        if not vf:
            gql(tw, "mutation($i:CreateViewFieldInput!){ createViewField(input:$i){ id } }",
                {"i": {"viewId": vue_id, "fieldMetadataId": fid[nom], "position": pos, "isVisible": True,
                       "viewFieldGroupId": principal["id"]}})
            n += 1
            continue
        if vf["viewFieldGroupId"] != principal["id"]:
            gql(tw, "mutation($i:UpdateViewFieldInput!){ updateViewField(input:$i){ id } }",
                {"i": {"id": vf["id"], "update": {"viewFieldGroupId": principal["id"]}}})
            n += 1
        n += maj_view_field(tw, vf, pos, True)
    for vf in vue["viewFields"]:
        if nom_de.get(vf["fieldMetadataId"]) not in FICHE:
            n += maj_view_field(tw, vf, 100 + vf["position"] if vf["position"] < 100 else vf["position"], False)

    # Blocs « Contacts » et « Affaires » sous les champs
    for w in widgets:
        nom = nom_de.get((w.get("configuration") or {}).get("fieldMetadataId"))
        if w["type"] == "FIELD" and nom in TITRES_WIDGETS and w["title"] != TITRES_WIDGETS[nom]:
            gql(tw, "mutation($id:String!,$i:UpdatePageLayoutWidgetInput!){ updatePageLayoutWidget(id:$id,input:$i){ id } }",
                {"id": w["id"], "i": {"title": TITRES_WIDGETS[nom]}})
            n += 1

    # 2. Formulaire natif « + Nouveau » ----------------------------------------------------
    form = next((p for p in layouts if p["type"] == "RECORD_FORM"), None)
    if form:
        for w in (w for t in form["tabs"] for w in t["widgets"] if w["type"] == "FORM_FIELD"):
            nom = nom_de.get((w.get("configuration") or {}).get("fieldMetadataId"))
            actif = nom in CREATION
            maj = {}
            if w["isActive"] != actif:
                maj["isActive"] = actif
            if actif and (w.get("position") or {}).get("index") != CREATION.index(nom):
                maj["position"] = {"layoutMode": "VERTICAL_LIST", "index": CREATION.index(nom)}
            if maj:
                gql(tw, "mutation($id:String!,$i:UpdatePageLayoutWidgetInput!){ updatePageLayoutWidget(id:$id,input:$i){ id } }",
                    {"id": w["id"], "i": maj})
                n += 1

    # 3. Listes « All Companies » -----------------------------------------------------------
    vues = gql(tw, "query($o:String!){ getViews(objectMetadataId:$o){ id type viewFields{ id fieldMetadataId isVisible position } } }",
               {"o": obj["id"]})["getViews"]
    for v in (v for v in vues if v["type"] == "TABLE"):
        par_champ = {vf["fieldMetadataId"]: vf for vf in v["viewFields"]}
        for pos, nom in enumerate(LISTE):
            vf = par_champ.get(fid[nom])
            if vf:
                n += maj_view_field(tw, vf, pos, True)
            else:
                gql(tw, "mutation($i:CreateViewFieldInput!){ createViewField(input:$i){ id } }",
                    {"i": {"viewId": v["id"], "fieldMetadataId": fid[nom], "position": pos, "isVisible": True}})
                n += 1
        for vf in v["viewFields"]:
            if nom_de.get(vf["fieldMetadataId"]) not in LISTE and vf["isVisible"]:
                n += maj_view_field(tw, vf, 100 + vf["position"], False)

    print(f"Entreprise : {n} réglage(s) d'affichage modifié(s) (aucun champ supprimé).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
