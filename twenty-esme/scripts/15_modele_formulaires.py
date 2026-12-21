"""Modèle de données des formulaires « Nouveau contact » / « Nouveau lead » (docs/plan_formulaires.md).

Relançable : ne crée que ce qui manque, ne supprime rien (les anciennes options restent).
    python scripts/15_modele_formulaires.py --dry-run
"""
import argparse
import sys

from lib.metadata import Metadata, opts
from lib.twenty import Twenty

EUR = {"amountMicros": None, "currencyCode": "'EUR'"}


def build(m: Metadata) -> None:
    # ---------------------------------------------------------------- Entreprise
    c = "company"
    m.ensure_field(c, "effectifInsee", "TEXT", "Effectif (INSEE)", icon="IconUsers",
                   description="Tranche d'effectif de l'entreprise entière (SIREN), source INSEE")
    m.ensure_field(c, "anneeEffectif", "NUMBER", "Année de l'effectif", icon="IconCalendar")
    m.ensure_field(c, "tailleFinancement", "SELECT", "Taille pour le financement", icon="IconCoins",
                   default="'A_VERIFIER'", options=opts(
                       ("MOINS_11", "Moins de 11"), ("DE_11_A_49", "11 à 49"), ("DE_50_A_299", "50 à 299"),
                       ("PLUS_300", "300 et plus"), ("A_VERIFIER", "À vérifier")))
    m.ensure_options(c, "opco", [
        ("AKTO", "AKTO"), ("CONSTRUCTYS", "Constructys"), ("ATLAS", "Atlas"), ("OPCO_2I", "OPCO 2i"),
        ("OPCO_EP", "OPCO EP"), ("OPCOMMERCE", "L'Opcommerce"), ("UNIFORMATION", "Uniformation (Cohésion sociale)"),
        ("AFDAS", "AFDAS"), ("OCAPIAT", "OCAPIAT"), ("OPCO_MOBILITES", "OPCO Mobilités"), ("OPCO_SANTE", "OPCO Santé"),
        ("A_VERIFIER", "À vérifier")])
    m.ensure_field_props(c, "siret", isUnique=True,
                         description="14 chiffres, sans espace. Unique : une fiche par établissement.")
    m.ensure_field_props(c, "trancheEffectif", isActive=False)  # remplacé par effectif INSEE + taille (masqué, pas supprimé)

    # ---------------------------------------------------------------- Personne
    p = "person"
    m.ensure_field(p, "typeContact", "SELECT", "Type de contact", icon="IconUserQuestion", options=opts(
        ("ENTREPRISE", "Contact d'entreprise"), ("PARTICULIER", "Particulier")))
    m.ensure_options(p, "rolesContact", [
        ("DECIDEUR_METIER", "Décideur"), ("RH_RECRUTEMENT", "RH ou formation"), ("RECRUTEUR", "Recruteur"),
        ("MANAGER_METIER", "Manager métier"), ("PRESCRIPTEUR", "Prescripteur"), ("PARTICIPANT", "Participant"),
        ("CANDIDAT_POEI", "Candidat POEI")])
    m.ensure_options(p, "statutPro", [
        ("DEMANDEUR_EMPLOI", "Demandeur d'emploi"), ("SALARIE", "Salarié"), ("INTERIMAIRE", "Intérimaire"),
        ("INDEPENDANT", "Freelance ou indépendant"), ("GERANT", "Gérant"), ("AUTRE", "Autre")])
    m.ensure_options(p, "sourceLead", [
        ("PROSPECTION_SORTANTE", "Prospection"), ("SITE_WEB", "Site web"), ("DEMANDE_MAIL", "Demande par mail"),
        ("VISITE_CENTRE", "Visite en centre"), ("OFFRE_EMPLOI", "Offre d'emploi"),
        ("APPEL_OFFRES", "Appel d'offres"), ("RECOMMANDATION", "Recommandation"), ("SALON", "Salon"),
        ("AUTRE", "Autre"), ("BOOKINGS", "Bookings"), ("TELEPHONE_ENTRANT", "Téléphone entrant"),
        ("LINKEDIN", "LinkedIn"), ("IMPORT_GOOGLE_SHEET", "Import Google Sheet"), ("IMPORT_EUDONET", "Import Eudonet")])
    m.ensure_field_props(p, "jobTitle", label="Poste / métier")
    m.ensure_field(p, "adressePostale", "ADDRESS", "Adresse postale", icon="IconMapPin")
    m.ensure_field(p, "projet", "SELECT", "Projet", icon="IconTarget", options=opts(
        ("MONTEE_COMPETENCES", "Montée en compétences"), ("RECONVERSION", "Reconversion"), ("VAE", "VAE"),
        ("RECHERCHE_EMPLOI", "Recherche d'emploi")))
    m.ensure_field(p, "niveauDiplome", "SELECT", "Niveau de diplôme", icon="IconSchool", options=opts(
        ("SANS_DIPLOME", "Sans diplôme"), ("CAP_BEP", "CAP-BEP"), ("BAC", "Bac"), ("BAC_2", "Bac+2"),
        ("BAC_3", "Bac+3"), ("BAC_5_PLUS", "Bac+5 et plus")))
    m.ensure_field(p, "disponibilite", "TEXT", "Disponibilité", icon="IconCalendarTime")
    m.ensure_field(p, "zoneMobilite", "TEXT", "Ville ou zone de mobilité", icon="IconMap")
    m.ensure_field(p, "interessePoei", "BOOLEAN", "Intéressé par une POEI", default=False, icon="IconBriefcase")
    m.ensure_field(p, "nomEmployeur", "TEXT", "Employeur ou agence", icon="IconBuilding",
                   description="Salarié ou intérimaire : nom de l'employeur ou de l'agence d'intérim")
    m.ensure_field(p, "siretIndependant", "TEXT", "SIRET (indépendant / gérant)", icon="IconId")
    m.ensure_relation(p, "porteurAffaires", "Porteur d'affaires", "workspaceMember", "contactsPortes",
                      "Contacts portés", icon="IconUserDollar", target_icon="IconAddressBook")

    # ---------------------------------------------------------------- Session
    m.ensure_field("sessionFormation", "typeSession", "SELECT", "Type de session", icon="IconCategory",
                   default="'INTER'", options=opts(("INTER", "Inter"), ("POEI", "POEI")))

    # ---------------------------------------------------------------- Poste POEI (ex-« Offre d'emploi »)
    m.ensure_object_labels("offreEmploi", "Poste POEI", "Postes POEI",
                           "Postes à pourvoir repérés ou confiés par une entreprise, pour une POEI")
    m.ensure_relation("offreEmploi", "affairePoei", "Lead POEI", "opportunity", "postesPoei", "Postes POEI",
                      icon="IconTargetArrow", target_icon="IconBriefcase")

    # ---------------------------------------------------------------- Ligne de formation
    m.ensure_object("ligneFormation", "lignesFormation", "Ligne de formation", "Lignes de formation",
                    "IconListDetails", "Formation du catalogue ou demande sur-mesure rattachée à un lead")
    lf = "ligneFormation"
    m.ensure_relation(lf, "affaire", "Lead", "opportunity", "lignesFormation", "Lignes de formation",
                      icon="IconTargetArrow", target_icon="IconListDetails")
    m.ensure_relation(lf, "formation", "Formation", "formation", "lignesFormation", "Lignes de formation",
                      icon="IconSchool", target_icon="IconListDetails")
    m.ensure_relation(lf, "session", "Session", "sessionFormation", "lignesFormation", "Lignes de formation",
                      icon="IconCalendarEvent", target_icon="IconListDetails")
    m.ensure_field(lf, "demandeSurMesure", "TEXT", "Demande sur-mesure", icon="IconPencil",
                   description="Si la formation n'est pas au catalogue : décrire le besoin")
    m.ensure_field(lf, "nbParticipants", "NUMBER", "Participants", icon="IconUsers")
    m.ensure_field(lf, "prixHt", "CURRENCY", "Prix HT", default=EUR, icon="IconCurrencyEuro")
    m.ensure_field(lf, "donneeTest", "BOOLEAN", "Donnée de test", default=False, icon="IconFlask")

    # ---------------------------------------------------------------- Candidature
    m.ensure_object("candidature", "candidatures", "Candidature", "Candidatures", "IconFileCv",
                    "Un particulier candidat sur un poste POEI")
    ca = "candidature"
    m.ensure_relation(ca, "personne", "Candidat", "person", "candidatures", "Candidatures",
                      icon="IconUser", target_icon="IconFileCv")
    m.ensure_relation(ca, "poste", "Poste POEI", "offreEmploi", "candidatures", "Candidatures",
                      icon="IconBriefcase", target_icon="IconFileCv")
    m.ensure_field(ca, "statut", "SELECT", "Statut", icon="IconProgress", default="'A_QUALIFIER'", options=opts(
        ("A_QUALIFIER", "À qualifier"), ("PRESELECTIONNE", "Présélectionné"), ("ENTRETIEN", "Entretien"),
        ("RETENU", "Retenu"), ("NON_RETENU", "Non retenu"), ("DESISTE", "Désisté")))
    m.ensure_field(ca, "dateCandidature", "DATE", "Date de candidature", icon="IconCalendar")
    m.ensure_field(ca, "donneeTest", "BOOLEAN", "Donnée de test", default=False, icon="IconFlask")


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()
    m = Metadata(Twenty(), dry_run=a.dry_run)
    try:
        build(m)
    finally:
        print("\n".join(l for l in m.log if not l.startswith("=")))
        n = sum(1 for l in m.log if l[0] in "+~")
        print(f"\n{n} changement(s) {'prévu(s)' if a.dry_run else 'appliqué(s)'}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
