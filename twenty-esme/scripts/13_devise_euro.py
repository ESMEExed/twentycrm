"""Met l'euro comme devise par défaut de tous les champs montant (relançable sans effet de bord)."""
import sys

from lib.twenty import Twenty

DEFAUT = {"amountMicros": None, "currencyCode": "'EUR'"}


def main() -> int:
    tw = Twenty()
    r = tw.get("/rest/metadata/objects")
    objs = r["data"] if isinstance(r.get("data"), list) else r["data"]["objects"]
    for o in objs:
        for f in o["fields"]:
            if f["type"] != "CURRENCY":
                continue
            if (f.get("defaultValue") or {}).get("currencyCode") == "'EUR'":
                print(f"= {o['nameSingular']}.{f['name']} déjà en euros")
                continue
            tw.patch(f"/rest/metadata/fields/{f['id']}", {"defaultValue": DEFAUT})
            print(f"+ {o['nameSingular']}.{f['name']} → euros par défaut")
    return 0


if __name__ == "__main__":
    sys.exit(main())
