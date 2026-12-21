#!/usr/bin/env python3
"""Crée les paramètres manquants (objet « Paramètres »). N'écrase jamais une valeur réglée à la main."""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from lib.twenty import Twenty  # noqa: E402

PARAMS = [
    # clé, nombre, texte, pipeline, description
    ("HEURE_VERIFICATION_QUOTIDIENNE", 8, None, "TOUS", "Heure (Paris) de la vérification quotidienne, jours ouvrés"),
    ("SESSION_CONFIRMATION_JOURS_OUVRES", 15, None, "INTER", "Confirmation/annulation d'une session : J-N jours ouvrés"),
    ("SESSION_ALERTE_REMPLISSAGE", 10, None, "INTER", "Alerte « presque complète » à partir de N inscrits"),
    ("SESSION_SEUIL_OUVERTURE_DEFAUT", 5, None, "INTER", "Seuil d'ouverture si la formation n'en a pas"),
    ("RELANCE_PAIEMENT_JOURS", 30, None, "TOUS", "Relance si facturé et non payé après N jours"),
    ("RECONTACT_APRES_PERTE_MOIS", 3, None, "TOUS", "Nouveau contact N mois après une affaire perdue"),
    ("FERMETURES", None, "", "TOUS", "Dates de fermeture ESME (AAAA-MM-JJ, séparées par des virgules) : pas d'envoi ni de relance"),
    ("ENVOI_FENETRE", None, "08:30-10:00", "TOUS", "Fenêtre d'envoi des mails (heure de Paris)"),
    ("APPELS_CRENEAUX", None, "10:00-11:30,14:00-16:30", "TOUS", "Créneaux des tâches d'appel ; ni lundi matin ni vendredi après-midi"),
    ("MODE_TEST", 1, None, "TOUS", "1 = envois limités aux destinataires de LISTE_BLANCHE_TEST ; 0 = production"),
    ("LISTE_BLANCHE_TEST", None, "", "TOUS", "Adresses de test autorisées (séparées par des virgules)"),
    ("LIEN_CATALOGUE_GENERAL", None, "", "TOUS", "Lien du catalogue général (mails)"),
    ("LIEN_CATALOGUE_ENERGIES_SERVICES", None, "", "TOUS", "Lien du catalogue Énergies & services (mails)"),
    ("LIEN_CATALOGUE_INDUSTRIE", None, "", "TOUS", "Lien du catalogue Industrie (mails)"),
    ("LIEN_CATALOGUE_NUMERIQUE", None, "", "TOUS", "Lien du catalogue Numérique (mails)"),
    ("LIEN_CATALOGUE_MANAGEMENT_TRANSFORMATION", None, "", "TOUS", "Lien du catalogue Management de la transformation (mails)"),
    ("LIEN_SIMULATEUR_PDC", None, "", "TOUS", "Lien du simulateur de plan de développement des compétences (mails)"),
    ("LIEN_QUESTIONNAIRE_SATISFACTION", None, "", "TOUS", "Lien du questionnaire de satisfaction (mail fin de formation)"),
]


def main() -> int:
    tw = Twenty()
    existing = {r["name"] for r in tw.list_records("parametres")}
    for cle, nombre, texte, pipeline, desc in PARAMS:
        if cle in existing:
            print(f"= {cle}")
            continue
        body = {"name": cle, "pipeline": pipeline, "notes": desc}
        if nombre is not None:
            body["valeurNombre"] = nombre
        if texte is not None:
            body["valeur"] = texte
        tw.post("/rest/parametres", body)
        print(f"+ {cle}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
