"""Complète les entreprises existantes qui ont un SIRET (relançable).

Appelle la fonction de l'application /s/entreprises/completer pour chaque entreprise ayant un SIRET.
Seuls les champs VIDES (ou « À vérifier ») sont remplis : rien de ce qui a été saisi n'est remplacé.
"""
import sys
import time

from lib.twenty import Twenty


def main() -> int:
    tw = Twenty()
    entreprises = [c for c in tw.list_records("companies") if (c.get("siret") or "").strip()]
    print(f"{len(entreprises)} entreprise(s) avec un SIRET.")
    bilan = {"completees": 0, "deja": 0, "erreurs": 0}
    for c in entreprises:
        r = tw.session.post(f"{tw.base}/s/entreprises/completer", json={"id": c["id"]}, timeout=60).json()
        if not r.get("ok"):
            bilan["erreurs"] += 1
            print(f"  ! {c['name']} : {r.get('message')}")
        elif r.get("champs"):
            bilan["completees"] += 1
            print(f"  + {c['name']} : {', '.join(r['champs'])}")
        else:
            bilan["deja"] += 1
        time.sleep(1.3)
    print(f"{bilan['completees']} complétée(s), {bilan['deja']} déjà remplie(s), {bilan['erreurs']} à vérifier.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
