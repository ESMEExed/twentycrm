#!/usr/bin/env python3
"""Génère app/src/constants/pipelines.ts depuis config/pipelines.json (source unique des étapes)."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
cfg = {k: v for k, v in json.loads((ROOT / "config/pipelines.json").read_text(encoding="utf-8")).items() if not k.startswith("_")}
out = ROOT / "app/src/constants/pipelines.ts"
out.write_text(
    "// FICHIER GÉNÉRÉ par scripts/gen_constantes_app.py depuis config/pipelines.json : ne pas modifier à la main.\n"
    "export type Etape = [valeur: string, libelle: string, phaseGlobale: string];\n"
    "export type Pipeline = { champ: string; libelleChamp: string; vue: string; icone: string; etapes: Etape[] };\n"
    f"export const PIPELINES: Record<string, Pipeline> = {json.dumps(cfg, ensure_ascii=False, indent=2)};\n",
    encoding="utf-8",
)
print(f"écrit {out.relative_to(ROOT)}")
