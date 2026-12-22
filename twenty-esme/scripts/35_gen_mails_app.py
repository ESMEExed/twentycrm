#!/usr/bin/env python3
"""Génère app/src/data/mails-inter.ts depuis docs/mails_inter_proposition.md (source unique des textes).
Après une modification des textes : relancer ce script puis `npx twenty app apply`.
Usage : python3 scripts/35_gen_mails_app.py"""
import importlib.util, json, pathlib

RACINE = pathlib.Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("apercu", RACINE / "scripts/31_apercu_mails.py")
apercu = importlib.util.module_from_spec(spec); spec.loader.exec_module(apercu)

mails = {code: {"etape": etape, "quand": quand, "objet": objet, "lignes": corps}
         for code, etape, quand, objet, corps in apercu.lire_mails()}
out = RACINE / "app/src/data/mails-inter.ts"
out.write_text(
    "// FICHIER GÉNÉRÉ par scripts/35_gen_mails_app.py depuis docs/mails_inter_proposition.md : ne pas modifier à la main.\n"
    "export type ModeleMail = { etape: string; quand: string; objet: string; lignes: string[] };\n"
    f"export const MAILS_INTER: Record<string, ModeleMail> = {json.dumps(mails, ensure_ascii=False, indent=2)};\n",
    encoding="utf-8")
print(f"{len(mails)} modèles -> {out.relative_to(RACINE)}")
