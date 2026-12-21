#!/usr/bin/env python3
"""Phase 0 : état des lieux de l'espace Twenty. LECTURE SEULE : aucun appel d'écriture.

Produit :
  out/etat_des_lieux_<date>.json  (brut, non versionné : peut contenir des données personnelles)
  out/etat_des_lieux_<date>.md    (synthèse lisible)

Usage : python3 scripts/00_etat_des_lieux.py
"""
from __future__ import annotations

import json
import sys
from datetime import datetime
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from lib.twenty import ROOT, Twenty, TwentyError  # noqa: E402

OUT = ROOT / "out"


def try_(label: str, fn, report: dict):
    try:
        return fn()
    except Exception as exc:  # on veut un rapport complet même si un appel échoue
        report.setdefault("erreurs", []).append(f"{label}: {exc}")
        return None


def main() -> int:
    tw = Twenty()
    report: dict = {"date": datetime.now().isoformat(timespec="seconds"), "base": tw.base}

    # 1. Connexion + version
    report["sante"] = try_("healthz", lambda: tw.get("/healthz"), report)
    report["client_config"] = try_("client-config", lambda: tw.get("/client-config"), report)

    # 2. Objets et champs (métadonnées)
    meta = try_("metadata/objects", lambda: tw.get("/rest/metadata/objects", params={"limit": 200}), report)
    objects = []
    if meta:
        d = meta.get("data", [])
        raw = d.get("objects", []) if isinstance(d, dict) else d
        for o in raw:
            objects.append(
                {
                    "nom": o.get("nameSingular"),
                    "pluriel": o.get("namePlural"),
                    "libelle": o.get("labelSingular"),
                    "personnalise": o.get("isCustom"),
                    "systeme": o.get("isSystem"),
                    "actif": o.get("isActive"),
                    "champs": [
                        {
                            "nom": f.get("name"),
                            "libelle": f.get("label"),
                            "type": f.get("type"),
                            "personnalise": f.get("isCustom"),
                            "actif": f.get("isActive"),
                            "options": [opt.get("label") for opt in (f.get("options") or [])] or None,
                        }
                        for f in o.get("fields", [])
                        if not f.get("isSystem")
                    ],
                }
            )
    report["objets"] = objects

    # 3. Volume de données par objet métier (démo comprise)
    counts = {}
    for o in objects:
        if o["systeme"] or not o["actif"]:
            continue
        plural = o["pluriel"]
        res = try_(f"count {plural}", lambda p=plural: tw.graphql(f"{{ {p} {{ totalCount }} }}"), report)
        if res:
            counts[plural] = res[plural]["totalCount"]
    report["volumes"] = counts

    # 4. Workflows, versions, membres
    report["workflows"] = try_("workflows", lambda: tw.list_records("workflows"), report)
    report["workflowVersions"] = try_("workflowVersions", lambda: tw.list_records("workflowVersions"), report)
    members = try_("workspaceMembers", lambda: tw.list_records("workspaceMembers"), report) or []
    report["membres"] = [
        {"id": m.get("id"), "nom": m.get("name"), "email": m.get("userEmail"), "langue": m.get("locale")}
        for m in members
    ]
    report["comptes_mail"] = try_("connectedAccounts", lambda: tw.list_records("connectedAccounts"), report)

    OUT.mkdir(exist_ok=True)
    stamp = datetime.now().strftime("%Y%m%d_%H%M")
    (OUT / f"etat_des_lieux_{stamp}.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")

    # Synthèse Markdown
    cc = report.get("client_config") or {}
    lines = [
        f"# État des lieux Twenty ({report['date']})",
        "",
        f"- API : {tw.base}",
        f"- Santé : {report.get('sante')}",
        f"- Version (client-config) : {cc.get('appVersion') or cc.get('version') or 'non exposée'}",
        "",
        "## Objets métier (hors système)",
        "",
        "| Objet | Personnalisé | Enregistrements | Champs |",
        "|---|---|---|---|",
    ]
    for o in objects:
        if o["systeme"]:
            continue
        lines.append(f"| {o['libelle']} (`{o['nom']}`) | {o['personnalise']} | {counts.get(o['pluriel'], '?')} | {len(o['champs'])} |")
    lines += ["", "## Workflows", ""]
    for w in report.get("workflows") or []:
        lines.append(f"- {w.get('name')} : statuts {w.get('statuses')}, dernière version {w.get('lastPublishedVersionId')}")
    lines += ["", "## Membres", ""]
    for m in report["membres"]:
        nom = m["nom"] or {}
        lines.append(f"- {nom.get('firstName', '')} {nom.get('lastName', '')} <{m['email']}>")
    lines += ["", "## Comptes mail connectés", ""]
    for a in report.get("comptes_mail") or []:
        lines.append(f"- {a.get('provider')} : {a.get('handle')}")
    if report.get("erreurs"):
        lines += ["", "## Appels en erreur", ""] + [f"- {e}" for e in report["erreurs"]]
    md = OUT / f"etat_des_lieux_{stamp}.md"
    md.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(md.read_text(encoding="utf-8"))
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except TwentyError as exc:
        print(f"ERREUR : {exc}", file=sys.stderr)
        sys.exit(1)
