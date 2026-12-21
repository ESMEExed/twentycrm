#!/usr/bin/env python3
"""Phase 1 : modèle de données ESME Executive Education (idempotent, sans suppression).

Usage :
  python3 scripts/10_modele_donnees.py --dry-run   # affiche ce qui serait créé
  python3 scripts/10_modele_donnees.py             # crée ce qui manque

Choix (validés en phase 0) :
- Conseiller attribué = champ natif « owner » des Opportunités (membre de l'espace) ;
  « Pris en charge par » = champ natif « accountOwner » des Entreprises.
- Appels : objets natifs call / callRecording (pas d'objet personnalisé pour l'instant).
- Les étapes des 5 pipelines sont créées par 20_pipelines.py (phase 2).
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from lib.metadata import Metadata, opts  # noqa: E402
from lib.twenty import Twenty  # noqa: E402

DOMAINES = opts(
    ("ENERGIES_SERVICES", "Énergies & services"),
    ("INDUSTRIE", "Industrie"),
    ("NUMERIQUE", "Numérique"),
    ("MANAGEMENT_TRANSFORMATION", "Management de la transformation"),
)
PUBLIC_POEI = opts(("ACCES_INGENIEUR", "Accès ingénieur"), ("ACCES_TECHNICIEN", "Accès technicien"))
DISPOSITIFS = opts(
    ("INTER", "Inter"), ("INTRA", "Intra"), ("POEI", "POEI"),
    ("APPEL_OFFRES", "Appel d'offres"), ("RECONVERSION_VAE", "Reconversion-VAE"),
)
REGIONS = opts(
    ("IDF", "Île-de-France"), ("AURA", "Auvergne-Rhône-Alpes"), ("HDF", "Hauts-de-France"),
    ("GRAND_EST", "Grand Est"), ("NORMANDIE", "Normandie"), ("BRETAGNE", "Bretagne"),
    ("PDL", "Pays de la Loire"), ("CVL", "Centre-Val de Loire"), ("BFC", "Bourgogne-Franche-Comté"),
    ("NOUVELLE_AQUITAINE", "Nouvelle-Aquitaine"), ("OCCITANIE", "Occitanie"), ("PACA", "Provence-Alpes-Côte d'Azur"),
    ("CORSE", "Corse"), ("OUTRE_MER", "Outre-mer"),
)


def build(m: Metadata) -> None:
    # ---------------------------------------------------------------- objets
    m.ensure_object("formation", "formations", "Formation", "Formations", "IconSchool", "Catalogue de formations")
    m.ensure_object("sessionFormation", "sessionsFormation", "Session", "Sessions", "IconCalendarEvent", "Sessions de formation (inter, POEI)")
    m.ensure_object("participation", "participations", "Participation", "Participations", "IconUserCheck", "Lien Affaire ↔ Personne (participants)")
    m.ensure_object("offreEmploi", "offresEmploi", "Offre d'emploi", "Offres d'emploi", "IconBriefcase", "Offres repérées pour la POEI")
    m.ensure_object("parametre", "parametres", "Paramètre", "Paramètres", "IconAdjustments", "Délais, seuils, fermetures, modes d'envoi")
    m.ensure_object("conseiller", "conseillers", "Conseiller", "Conseillers", "IconUserStar", "Tourniquet et lien Bookings")

    # ---------------------------------------------------------------- Donnée de test (partout)
    for o in ("company", "person", "opportunity", "formation", "sessionFormation", "participation", "offreEmploi"):
        m.ensure_field(o, "donneeTest", "BOOLEAN", "Donnée de test", default=False, icon="IconFlask",
                       description="Tag TEST : donnée fictive, supprimable après validation")

    # ---------------------------------------------------------------- Entreprises
    c = "company"
    m.ensure_field(c, "typeRelation", "SELECT", "Type de relation", icon="IconTag", options=opts(
        ("PROSPECT", "Prospect"), ("CLIENT", "Client"), ("ANCIEN_CLIENT", "Ancien client"),
        ("FINANCEUR", "Financeur"), ("PARTENAIRE", "Partenaire"), ("ACHETEUR_PUBLIC", "Acheteur public")))
    m.ensure_field(c, "secteur", "TEXT", "Secteur", icon="IconBuildingFactory")
    m.ensure_field(c, "domaineEsme", "MULTI_SELECT", "Domaine ESME visé", options=DOMAINES, icon="IconTarget")
    m.ensure_field(c, "trancheEffectif", "SELECT", "Taille (effectif)", icon="IconUsers", options=opts(
        ("TE_1_9", "1 à 9"), ("TE_10_49", "10 à 49"), ("TE_50_249", "50 à 249"),
        ("TE_250_999", "250 à 999"), ("TE_1000_4999", "1 000 à 4 999"), ("TE_5000_PLUS", "5 000 et plus")))
    m.ensure_field(c, "siret", "TEXT", "SIRET", icon="IconId")
    m.ensure_field(c, "ville", "TEXT", "Ville", icon="IconMapPin")
    m.ensure_field(c, "region", "SELECT", "Région", options=REGIONS, icon="IconMap")
    m.ensure_field(c, "adresseSiteFormation", "ADDRESS", "Adresse du site de formation (intra)", icon="IconMapPin")
    m.ensure_field(c, "opco", "SELECT", "OPCO de rattachement", icon="IconCoins", options=opts(
        ("AKTO", "AKTO"), ("CONSTRUCTYS", "Constructys"), ("ATLAS", "Atlas"), ("OPCO_2I", "OPCO 2i"),
        ("OPCO_EP", "OPCO EP"), ("OPCOMMERCE", "Opcommerce"), ("UNIFORMATION", "Uniformation"),
        ("AFDAS", "Afdas"), ("OCAPIAT", "Ocapiat"), ("OPCO_MOBILITES", "OPCO Mobilités"), ("OPCO_SANTE", "OPCO Santé")))
    m.ensure_field(c, "formatEmail", "TEXT", "Format des adresses mail", icon="IconAt",
                   description="Ex. prenom.nom@domaine.fr")
    m.ensure_field(c, "standardTelephonique", "PHONES", "Standard téléphonique")
    m.ensure_field(c, "emailGenerique", "EMAILS", "Mail générique")
    m.ensure_field(c, "nePasProspecter", "BOOLEAN", "Ne pas prospecter", default=False, icon="IconBan",
                   description="Bloque toute séquence automatique")
    m.ensure_field(c, "referencementFournisseur", "SELECT", "Référencement fournisseur", icon="IconChecklist",
                   options=opts(("A_FAIRE", "À faire"), ("EN_COURS", "En cours"), ("REFERENCE", "Référencé")))
    m.ensure_field(c, "scoreCompte", "NUMBER", "Score du compte", icon="IconStar")
    m.ensure_field(c, "dateDernierContact", "DATE_TIME", "Date du dernier contact", icon="IconClock")
    m.ensure_field(c, "caCumule", "CURRENCY", "CA cumulé", icon="IconCurrencyEuro",
                   description="Calculé par workflow (somme des affaires facturées)")

    # ---------------------------------------------------------------- Personnes
    p = "person"
    m.ensure_field(p, "civilite", "SELECT", "Civilité", icon="IconGenderBigender",
                   options=opts(("MADAME", "Madame"), ("MONSIEUR", "Monsieur")))
    m.ensure_field(p, "rolesContact", "MULTI_SELECT", "Rôle", icon="IconUserCircle", options=opts(
        ("RH_RECRUTEMENT", "RH / Recrutement"), ("DECIDEUR_METIER", "Décideur métier"),
        ("PRESCRIPTEUR", "Prescripteur"), ("PARTICIPANT", "Participant"), ("PARTICULIER", "Particulier"),
        ("CANDIDAT_POEI", "Demandeur d'emploi / candidat POEI")))
    m.ensure_field(p, "statutPro", "SELECT", "Statut professionnel", icon="IconBriefcase", options=opts(
        ("SALARIE", "Salarié"), ("DEMANDEUR_EMPLOI", "Demandeur d'emploi"),
        ("INDEPENDANT", "Indépendant"), ("AUTRE", "Autre")))
    m.ensure_field(p, "consentementProspection", "BOOLEAN", "Consentement prospection", default=False, icon="IconShieldCheck")
    m.ensure_field(p, "dateConsentement", "DATE_TIME", "Date du consentement", icon="IconCalendar")
    m.ensure_field(p, "sourceConsentement", "TEXT", "Source du consentement", icon="IconFileCheck")
    m.ensure_field(p, "nePlusContacter", "BOOLEAN", "Ne plus contacter", default=False, icon="IconBan",
                   description="Arrête toute séquence (demande RGPD)")
    m.ensure_field(p, "statutEmail", "SELECT", "Statut de l'adresse mail", icon="IconMailCheck", options=opts(
        ("NON_VERIFIEE", "Non vérifiée"), ("VALIDE", "Valide"), ("NON_REMISE", "Non remise")), default="'NON_VERIFIEE'")
    m.ensure_field(p, "sourceLead", "SELECT", "Source du lead", icon="IconAntenna", options=opts(
        ("SITE_WEB", "Site web"), ("BOOKINGS", "Bookings"), ("TELEPHONE_ENTRANT", "Téléphone entrant"),
        ("PROSPECTION_SORTANTE", "Prospection sortante"), ("OFFRE_EMPLOI", "Offre d'emploi"),
        ("APPEL_OFFRES", "Appel d'offres"), ("SALON", "Salon"), ("RECOMMANDATION", "Recommandation"),
        ("LINKEDIN", "LinkedIn"), ("IMPORT_GOOGLE_SHEET", "Import Google Sheet"), ("IMPORT_EUDONET", "Import Eudonet")))
    m.ensure_field(p, "niveauLead", "SELECT", "Niveau du lead", icon="IconFlame",
                   options=opts(("CHAUD", "Chaud"), ("TIEDE", "Tiède"), ("FROID", "Froid")))
    m.ensure_field(p, "dateDernierContact", "DATE_TIME", "Date du dernier contact", icon="IconClock")
    m.ensure_field(p, "syntheseIa", "TEXT", "Synthèse IA des échanges", icon="IconSparkles")
    m.ensure_relation(p, "employeur", "Employeur (transition pro)", "company", "salariesEnTransition",
                      "Salariés en transition", icon="IconBuilding", target_icon="IconUsers")

    # ---------------------------------------------------------------- Formations
    f = "formation"
    m.ensure_field(f, "code", "TEXT", "Code", icon="IconHash", description="Ex. INTR 110, DATAC 200")
    m.ensure_field(f, "domaine", "SELECT", "Domaine", options=DOMAINES, icon="IconTarget")
    m.ensure_field(f, "typeFormation", "SELECT", "Type", icon="IconCategory", options=opts(
        ("CATALOGUE_INTER", "Catalogue inter"), ("CATALOGUE_INTRA", "Catalogue intra"),
        ("SUR_MESURE", "Sur-mesure"), ("PARCOURS_POEI", "Parcours POEI"), ("CERTIFIANTE", "Certifiante (RS / RNCP)")))
    m.ensure_field(f, "publicPoei", "SELECT", "Public POEI", options=PUBLIC_POEI, icon="IconUsersGroup")
    m.ensure_field(f, "dureeHeures", "NUMBER", "Durée (heures)", icon="IconClockHour4", description="1 jour = 7 h")
    m.ensure_field(f, "prixInter", "CURRENCY", "Prix inter affiché", icon="IconCurrencyEuro")
    m.ensure_field(f, "codeRsRncp", "TEXT", "Code RS / RNCP", icon="IconCertificate")
    m.ensure_field(f, "eligibleCpf", "BOOLEAN", "Éligible CPF", default=False, icon="IconWallet")
    # Grille Tarifs 2027 (document interne du 17/12/2026)
    m.ensure_field(f, "niveauOffre", "SELECT", "Niveau d'offre", icon="IconCrown",
                   options=opts(("STANDARD", "Standard"), ("PREMIUM", "Premium")))
    m.ensure_field(f, "tarifIntra", "CURRENCY", "Tarif intra (session, ≤ 12 pers.)", icon="IconCurrencyEuro")
    m.ensure_field(f, "ouvertInter", "BOOLEAN", "Ouverte en inter", default=True, icon="IconUsersGroup")
    m.ensure_field(f, "seuilRentabiliteInter", "NUMBER", "Seuil de rentabilité inter (pers.)", icon="IconChartLine")
    m.ensure_field(f, "seuilOuvertureInter", "NUMBER", "Seuil d'ouverture inter (pers.)", icon="IconLock",
                   description="Minimum d'inscrits pour ouvrir une session inter (strict)")
    m.ensure_field(f, "coutMaxFormateurJour", "CURRENCY", "Coût max. formateur / jour", icon="IconCash",
                   description="Interne : plafond de rémunération journalière de l'intervenant")
    m.ensure_field(f, "dureeJours", "NUMBER", "Durée (jours)", icon="IconCalendar")

    # ---------------------------------------------------------------- Sessions
    s = "sessionFormation"
    m.ensure_relation(s, "formation", "Formation", "formation", "sessions", "Sessions",
                      icon="IconSchool", target_icon="IconCalendarEvent")
    m.ensure_field(s, "dateDebut", "DATE", "Date de début", icon="IconCalendar")
    m.ensure_field(s, "dateFin", "DATE", "Date de fin", icon="IconCalendar")
    m.ensure_field(s, "lieu", "SELECT", "Lieu", icon="IconMapPin",
                   options=opts(("PARIS", "Paris"), ("LYON", "Lyon"), ("SITE_CLIENT", "Site client")))
    m.ensure_field(s, "salle", "TEXT", "Salle", icon="IconDoor")
    m.ensure_field(s, "placesMax", "NUMBER", "Places max", default=12, icon="IconUsers")
    m.ensure_field(s, "inscrits", "NUMBER", "Inscrits", default=0, icon="IconUserCheck",
                   description="Mis à jour par workflow (participations « Inscrit »)")
    m.ensure_field(s, "placesRestantes", "NUMBER", "Places restantes", icon="IconUserPlus",
                   description="Calculé par workflow : places max − inscrits")
    m.ensure_field(s, "statut", "SELECT", "Statut", icon="IconProgress", default="'PLANIFIEE'", options=opts(
        ("PLANIFIEE", "Planifiée"), ("CONFIRMEE", "Confirmée"), ("ANNULEE", "Annulée"),
        ("EN_COURS", "En cours"), ("REALISEE", "Réalisée")))
    m.ensure_field(s, "dateLimiteConfirmation", "DATE", "Date limite de confirmation", icon="IconAlarm",
                   description="Début − 15 jours ouvrés (calculé par workflow)")
    m.ensure_field(s, "formateur", "TEXT", "Formateur", icon="IconChalkboard")
    m.ensure_field(s, "creneau", "SELECT", "Créneau", icon="IconClock", options=opts(
        ("JOURNEE", "Journée(s) complète(s)"), ("MATIN", "Matin"), ("APRES_MIDI", "Après-midi")))
    m.ensure_field(s, "datesRepli", "TEXT", "Dates de repli", icon="IconCalendarRepeat")
    m.ensure_field(s, "etatProgrammation", "TEXT", "État de la programmation", icon="IconInfoCircle",
                   description="Ex. « Proposée par le formateur — à confirmer par ESME EE »")
    m.ensure_field(s, "publicPoei", "SELECT", "Public POEI", options=PUBLIC_POEI, icon="IconUsersGroup",
                   description="Ne jamais mélanger ingénieurs et techniciens dans une session")

    # ---------------------------------------------------------------- Offres d'emploi
    oe = "offreEmploi"
    m.ensure_relation(oe, "entreprise", "Entreprise", "company", "offresEmploi", "Offres d'emploi",
                      icon="IconBuilding", target_icon="IconBriefcase")
    m.ensure_relation(oe, "publiePar", "Publiée par", "person", "offresEmploiPubliees", "Offres d'emploi publiées",
                      icon="IconUser", target_icon="IconBriefcase")
    m.ensure_field(oe, "lien", "LINKS", "Lien de l'annonce", icon="IconLink")
    m.ensure_field(oe, "source", "SELECT", "Source", icon="IconWorld", options=opts(
        ("INDEED", "Indeed"), ("FRANCE_TRAVAIL", "France Travail"), ("APEC", "APEC"),
        ("LINKEDIN", "LinkedIn"), ("SITE_CARRIERE", "Site carrière"), ("AUTRE", "Autre")))
    m.ensure_field(oe, "datePublication", "DATE", "Date de publication", icon="IconCalendar")
    m.ensure_field(oe, "nbPostes", "NUMBER", "Nombre de postes", default=1, icon="IconUsers")
    m.ensure_field(oe, "ville", "TEXT", "Ville", icon="IconMapPin")
    m.ensure_field(oe, "statut", "SELECT", "Statut", icon="IconProgress", default="'REPEREE'", options=opts(
        ("REPEREE", "Repérée"), ("ENTREPRISE_CONTACTEE", "Entreprise contactée"),
        ("CONVERTIE", "Convertie en affaire"), ("SANS_SUITE", "Sans suite")))

    # ---------------------------------------------------------------- Affaires (Opportunités)
    o = "opportunity"
    m.ensure_field(o, "dispositif", "SELECT", "Dispositif", options=DISPOSITIFS, icon="IconRoute")
    m.ensure_field(o, "typeClientPayeur", "SELECT", "Type de client payeur", icon="IconUser",
                   options=opts(("ENTREPRISE", "Entreprise"), ("PARTICULIER", "Particulier")))
    m.ensure_relation(o, "decideurMetier", "Décideur métier", "person", "affairesDecideur",
                      "Affaires (décideur métier)", icon="IconUserStar", target_icon="IconTargetArrow")
    m.ensure_relation(o, "formation", "Formation", "formation", "affaires", "Affaires",
                      icon="IconSchool", target_icon="IconTargetArrow")
    m.ensure_field(o, "surMesure", "BOOLEAN", "Sur-mesure", default=False, icon="IconTool")
    m.ensure_relation(o, "session", "Session", "sessionFormation", "affaires", "Affaires",
                      icon="IconCalendarEvent", target_icon="IconTargetArrow")
    m.ensure_field(o, "nbParticipants", "NUMBER", "Participants prévus", icon="IconUsers")
    m.ensure_field(o, "lieuRealisation", "ADDRESS", "Lieu de réalisation", icon="IconMapPin",
                   description="Intra : adresse du client")
    m.ensure_field(o, "financement", "MULTI_SELECT", "Financement", icon="IconCoins", options=opts(
        ("OPCO", "OPCO"), ("PLAN_DEV_COMPETENCES", "Plan de développement des compétences"), ("CPF", "CPF"),
        ("CPF_TRANSITION", "CPF de transition (Transitions Pro)"), ("FRANCE_TRAVAIL", "France Travail (POEI)"),
        ("AUTOFINANCEMENT", "Autofinancement"), ("MARCHE_PUBLIC", "Marché public")))
    m.ensure_field(o, "probabilite", "NUMBER", "Probabilité (%)", icon="IconPercentage")
    m.ensure_field(o, "phaseGlobale", "SELECT", "Phase globale", icon="IconStairs", default="'PROSPECTION'", options=opts(
        ("PROSPECTION", "Prospection"), ("PROPOSITION", "Proposition"), ("GAGNE", "Gagné"),
        ("EN_FORMATION", "En formation"), ("TERMINE", "Terminé"), ("FACTURE", "Facturé"), ("PERDU", "Perdu")),
        description="Mise à jour automatique à partir de l'étape du pipeline")
    m.ensure_field(o, "motifPerte", "SELECT", "Motif de perte", icon="IconMoodSad", options=opts(
        ("PRIX", "Prix"), ("FINANCEMENT_REFUSE", "Financement refusé"), ("CONCURRENT", "Concurrent"),
        ("PAS_DE_BESOIN", "Pas de besoin"), ("CALENDRIER", "Calendrier"), ("SANS_REPONSE", "Sans réponse"),
        ("AUTRE", "Autre")), description="Obligatoire si Perdu")
    m.ensure_field(o, "refDevisQueoval", "TEXT", "Réf. devis Queoval", icon="IconFileInvoice")
    m.ensure_field(o, "refConventionQueoval", "TEXT", "Réf. convention Queoval", icon="IconFileCertificate")
    m.ensure_field(o, "refFactureQueoval", "TEXT", "Réf. facture Queoval", icon="IconReceipt")
    m.ensure_field(o, "dateEntreeFormation", "DATE", "Date d'entrée en formation", icon="IconCalendar")
    m.ensure_field(o, "dateFinFormation", "DATE", "Date de fin de formation", icon="IconCalendar")
    m.ensure_field(o, "dateFacturation", "DATE", "Date de facturation", icon="IconCalendar")
    m.ensure_field(o, "datePaiement", "DATE", "Date de paiement", icon="IconCash")
    m.ensure_relation(o, "offreEmploi", "Offre d'emploi d'origine", "offreEmploi", "affaires", "Affaires",
                      icon="IconBriefcase", target_icon="IconTargetArrow")
    m.ensure_field(o, "posteVise", "TEXT", "Poste (POEI)", icon="IconId")
    m.ensure_field(o, "villePoste", "TEXT", "Ville du poste (POEI)", icon="IconMapPin")
    m.ensure_field(o, "nbPostes", "NUMBER", "Nombre de postes (POEI)", icon="IconUsers")
    m.ensure_field(o, "publicPoei", "SELECT", "Public POEI", options=PUBLIC_POEI, icon="IconUsersGroup")
    m.ensure_field(o, "refAo", "TEXT", "Réf. BOAMP / plateforme (AO)", icon="IconGavel")
    m.ensure_field(o, "dateLimiteDepot", "DATE_TIME", "Date limite de dépôt (AO)", icon="IconAlarm")
    m.ensure_field(o, "lienTendera", "LINKS", "Lien ESME TENDERA", icon="IconLink")
    m.ensure_field(o, "dateDernierContact", "DATE_TIME", "Date du dernier contact", icon="IconClock")
    m.ensure_field(o, "delaiPremierContactH", "NUMBER", "Délai avant 1er contact (h ouvrées)", icon="IconStopwatch")

    # ---------------------------------------------------------------- Participations
    pa = "participation"
    m.ensure_relation(pa, "affaire", "Affaire", "opportunity", "participations", "Participations",
                      icon="IconTargetArrow", target_icon="IconUserCheck")
    m.ensure_relation(pa, "personne", "Personne", "person", "participations", "Participations",
                      icon="IconUser", target_icon="IconUserCheck")
    m.ensure_relation(pa, "session", "Session", "sessionFormation", "participations", "Participations",
                      icon="IconCalendarEvent", target_icon="IconUserCheck")
    m.ensure_field(pa, "statut", "SELECT", "Statut", icon="IconProgress", default="'PRESSENTI'", options=opts(
        ("PRESSENTI", "Pressenti"), ("INSCRIT", "Inscrit"), ("EN_FORMATION", "En formation"),
        ("TERMINE", "Terminé"), ("ABANDON", "Abandon")))
    m.ensure_field(pa, "evaluation", "NUMBER", "Évaluation", icon="IconStar")
    m.ensure_field(pa, "certifie", "BOOLEAN", "Certifié", default=False, icon="IconCertificate")
    m.ensure_field(pa, "embauche", "BOOLEAN", "Embauché (POEI)", default=False, icon="IconBriefcase")

    # ---------------------------------------------------------------- Paramètres
    pr = "parametre"
    m.ensure_field(pr, "valeur", "TEXT", "Valeur (texte)", icon="IconForms")
    m.ensure_field(pr, "valeurNombre", "NUMBER", "Valeur (nombre)", icon="IconNumber")
    m.ensure_field(pr, "pipeline", "SELECT", "Pipeline", icon="IconRoute",
                   options=opts(("TOUS", "Tous"), *[(x["value"], x["label"]) for x in DISPOSITIFS]))
    m.ensure_field(pr, "notes", "TEXT", "Description", icon="IconInfoCircle")

    # ---------------------------------------------------------------- Conseillers
    co = "conseiller"
    m.ensure_field(co, "email", "EMAILS", "Mail professionnel", icon="IconMail")
    m.ensure_field(co, "lienBookings", "LINKS", "Lien Bookings", icon="IconCalendarPlus")
    m.ensure_field(co, "actifTourniquet", "BOOLEAN", "Actif dans le tourniquet", default=True, icon="IconRefresh")
    m.ensure_field(co, "ordreTourniquet", "NUMBER", "Ordre dans le tourniquet", icon="IconListNumbers")
    m.ensure_field(co, "derniereAttribution", "DATE_TIME", "Dernière attribution", icon="IconClock")
    m.ensure_relation(co, "membre", "Membre de l'espace", "workspaceMember", "fichesConseiller",
                      "Fiche conseiller", icon="IconUserCircle", target_icon="IconUserStar")
    m.ensure_field(co, "posteZadarma", "TEXT", "Poste Zadarma", icon="IconPhone",
                   description="Numéro de poste du standard Zadarma (ex. 100) : c'est ce poste qui sonne quand le conseiller clique sur « Appeler ».")

    # ---------------------------------------------------------------- Téléphonie (objets natifs d'appel)
    m.ensure_field("callRecording", "lienEnregistrement", "LINKS", "Écouter l'enregistrement", icon="IconPlayerPlay",
                   description="Lien Zadarma vers l'enregistrement (valable 60 jours).")


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()
    m = Metadata(Twenty(), dry_run=args.dry_run)
    try:
        build(m)
    finally:
        print("\n".join(m.log))
        created = sum(1 for line in m.log if line.startswith("+"))
        print(f"\n{created} élément(s) {'à créer' if args.dry_run else 'créé(s)'}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
