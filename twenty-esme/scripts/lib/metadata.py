"""Création idempotente d'objets et de champs via l'API Metadata de Twenty.

Chaque fonction vérifie l'existant par son nom technique avant de créer :
relancer un script ne crée pas de doublon. Rien n'est jamais supprimé ici.
"""
from __future__ import annotations

from .twenty import Twenty, TwentyError

COLORS = ["green", "turquoise", "sky", "blue", "purple", "pink", "red", "orange", "yellow", "gray"]


def opts(*pairs: tuple[str, str]) -> list[dict]:
    """[(VALEUR, 'Libellé'), ...] -> options Twenty."""
    return [
        {"value": v, "label": l, "position": i, "color": COLORS[i % len(COLORS)]}
        for i, (v, l) in enumerate(pairs)
    ]


class Metadata:
    def __init__(self, tw: Twenty, dry_run: bool = False) -> None:
        self.tw = tw
        self.dry = dry_run
        self.log: list[str] = []
        self.refresh()

    def refresh(self) -> None:
        data = self.tw.get("/rest/metadata/objects", params={"limit": 200})["data"]
        self.objects = {o["nameSingular"]: o for o in data}

    def obj(self, name: str) -> dict:
        if name not in self.objects:
            raise TwentyError(f"Objet introuvable : {name}")
        return self.objects[name]

    def field(self, obj_name: str, field_name: str) -> dict | None:
        for f in self.obj(obj_name)["fields"]:
            if f["name"] == field_name:
                return f
        return None

    # -- objets ---------------------------------------------------------------
    def ensure_object(self, singular, plural, label_s, label_p, icon, description="") -> None:
        if singular in self.objects:
            self.log.append(f"= objet {singular} existe")
            return
        self.log.append(f"+ objet {singular}")
        if self.dry:
            return
        self.tw.post(
            "/rest/metadata/objects",
            {
                "nameSingular": singular,
                "namePlural": plural,
                "labelSingular": label_s,
                "labelPlural": label_p,
                "icon": icon,
                "description": description,
            },
        )
        self.refresh()

    # -- champs ---------------------------------------------------------------
    def ensure_field(self, obj_name, name, ftype, label, *, options=None, default=None,
                     description="", icon=None, formula=None, settings=None) -> None:
        if obj_name not in self.objects and self.dry:
            self.log.append(f"+ champ {obj_name}.{name} ({ftype})")
            return
        if self.field(obj_name, name):
            self.log.append(f"= champ {obj_name}.{name} existe")
            return
        self.log.append(f"+ champ {obj_name}.{name} ({ftype})")
        if self.dry:
            return
        body = {
            "objectMetadataId": self.obj(obj_name)["id"],
            "type": ftype,
            "name": name,
            "label": label,
            "description": description,
            "isNullable": True,
        }
        if icon:
            body["icon"] = icon
        if options:
            body["options"] = options
        if default is not None:
            body["defaultValue"] = default
        if formula:
            body["formula"] = formula
        if settings:
            body["settings"] = settings
        created = self.tw.post("/rest/metadata/fields", body)
        self._append_field(obj_name, created)

    def ensure_relation(self, obj_name, name, label, target, target_name, target_label,
                        icon="IconLink", target_icon="IconLink", description="") -> None:
        """Relation N-1 : obj_name.name -> target ; champ inverse target.target_name (1-N)."""
        if (obj_name not in self.objects or target not in self.objects) and self.dry:
            self.log.append(f"+ relation {obj_name}.{name} -> {target}")
            return
        if self.field(obj_name, name):
            self.log.append(f"= relation {obj_name}.{name} existe")
            return
        self.log.append(f"+ relation {obj_name}.{name} -> {target} (inverse {target_name})")
        if self.dry:
            return
        self.tw.post(
            "/rest/metadata/fields",
            {
                "objectMetadataId": self.obj(obj_name)["id"],
                "type": "RELATION",
                "name": name,
                "label": label,
                "icon": icon,
                "description": description,
                "isNullable": True,
                "relationCreationPayload": {
                    "type": "MANY_TO_ONE",
                    "targetObjectMetadataId": self.obj(target)["id"],
                    "targetFieldLabel": target_label,
                    "targetFieldIcon": target_icon,
                    "targetFieldName": target_name,
                },
            },
        )
        self.refresh()

    def _append_field(self, obj_name: str, created: dict) -> None:
        data = created.get("data", created)
        if isinstance(data, dict):
            for v in data.values():
                if isinstance(v, dict) and v.get("name"):
                    self.objects[obj_name]["fields"].append(v)
                    return
        self.refresh()

    # -- listes et propriétés ---------------------------------------------------
    def ensure_options(self, obj_name, field_name, wanted, labels=None, colors=None) -> None:
        """Ajoute les options manquantes (et renomme les libellés demandés) sans en retirer.

        wanted : [(VALEUR, 'Libellé'), ...] dans l'ordre d'affichage souhaité ;
        les options existantes absentes de `wanted` sont conservées à la fin.
        """
        f = self.field(obj_name, field_name)
        if not f:
            raise TwentyError(f"Champ introuvable : {obj_name}.{field_name}")
        actuelles = {o["value"]: o for o in f.get("options") or []}
        nouvelles, pos = [], 0
        changement = False
        for valeur, libelle in wanted:
            o = dict(actuelles.get(valeur) or {"value": valeur, "color": (colors or {}).get(valeur) or COLORS[pos % len(COLORS)]})
            if o.get("label") != libelle:
                changement = True
            if valeur not in actuelles:
                self.log.append(f"+ option {obj_name}.{field_name} = {valeur}")
            o.update(label=libelle, position=pos)
            nouvelles.append(o)
            pos += 1
        for valeur, o in actuelles.items():
            if valeur not in dict(wanted):
                nouvelles.append({**o, "position": pos})
                pos += 1
        ordre = [o["value"] for o in sorted(actuelles.values(), key=lambda o: o.get("position", 0))]
        if not changement and ordre == [o["value"] for o in nouvelles]:
            self.log.append(f"= options {obj_name}.{field_name} à jour")
            return
        self.log.append(f"~ options {obj_name}.{field_name}")
        if not self.dry:
            self.tw.patch(f"/rest/metadata/fields/{f['id']}", {"options": nouvelles})
            self.refresh()

    def ensure_field_props(self, obj_name, field_name, **props) -> None:
        """Met à jour des propriétés (label, isActive, isUnique, description…) si elles diffèrent."""
        f = self.field(obj_name, field_name)
        if not f:
            raise TwentyError(f"Champ introuvable : {obj_name}.{field_name}")
        diff = {k: v for k, v in props.items() if f.get(k) != v}
        if not diff:
            self.log.append(f"= {obj_name}.{field_name} à jour")
            return
        self.log.append(f"~ {obj_name}.{field_name} {diff}")
        if not self.dry:
            self.tw.patch(f"/rest/metadata/fields/{f['id']}", diff)
            self.refresh()

    def ensure_object_labels(self, obj_name, label_s, label_p, description=None) -> None:
        o = self.obj(obj_name)
        diff = {k: v for k, v in {"labelSingular": label_s, "labelPlural": label_p, "description": description}.items()
                if v is not None and o.get(k) != v}
        if not diff:
            self.log.append(f"= libellés {obj_name} à jour")
            return
        self.log.append(f"~ libellés {obj_name} {diff}")
        if not self.dry:
            self.tw.patch(f"/rest/metadata/objects/{o['id']}", diff)
            self.refresh()
