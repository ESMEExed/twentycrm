// FICHIER GÉNÉRÉ par scripts/gen_constantes_app.py depuis config/pipelines.json : ne pas modifier à la main.
export type Etape = [valeur: string, libelle: string, phaseGlobale: string];
export type Pipeline = { champ: string; libelleChamp: string; vue: string; icone: string; etapes: Etape[] };
export const PIPELINES: Record<string, Pipeline> = {
  "INTER": {
    "champ": "etapeInter",
    "libelleChamp": "Étape Inter",
    "vue": "Pipeline Inter",
    "icone": "IconUsersGroup",
    "etapes": [
      [
        "LEAD",
        "Lead entrant",
        "PROSPECTION"
      ],
      [
        "LEAD_IDENTIFIE",
        "Lead identifié (prospection à froid)",
        "PROSPECTION"
      ],
      [
        "CONTACTE",
        "Contacté",
        "PROSPECTION"
      ],
      [
        "RDV_PLANIFIE",
        "RDV planifié",
        "PROSPECTION"
      ],
      [
        "QUALIFIE",
        "Qualifié",
        "PROSPECTION"
      ],
      [
        "DEVIS_ENVOYE",
        "Devis envoyé (Queoval)",
        "PROPOSITION"
      ],
      [
        "FINANCEMENT_EN_COURS",
        "Financement en cours",
        "PROPOSITION"
      ],
      [
        "GAGNE",
        "Gagné",
        "GAGNE"
      ],
      [
        "SESSION_CONFIRMEE",
        "Session confirmée (J-15)",
        "GAGNE"
      ],
      [
        "ENTREE_FORMATION",
        "Entrée en formation",
        "EN_FORMATION"
      ],
      [
        "FIN_FORMATION",
        "Fin de formation",
        "TERMINE"
      ],
      [
        "FACTURE",
        "Facturé",
        "FACTURE"
      ],
      [
        "PERDU",
        "Perdu",
        "PERDU"
      ]
    ]
  },
  "INTRA": {
    "champ": "etapeIntra",
    "libelleChamp": "Étape Intra",
    "vue": "Pipeline Intra",
    "icone": "IconBuildingFactory2",
    "etapes": [
      [
        "LEAD",
        "Lead entrant / identifié",
        "PROSPECTION"
      ],
      [
        "CONTACTE",
        "Contacté",
        "PROSPECTION"
      ],
      [
        "RDV_DECOUVERTE",
        "RDV de découverte planifié",
        "PROSPECTION"
      ],
      [
        "ANALYSE_BESOIN",
        "Analyse du besoin (Queoval)",
        "PROSPECTION"
      ],
      [
        "PROPOSITION_ENVOYEE",
        "Proposition / devis envoyé (Queoval)",
        "PROPOSITION"
      ],
      [
        "NEGOCIATION",
        "Négociation",
        "PROPOSITION"
      ],
      [
        "GAGNE",
        "Gagné",
        "GAGNE"
      ],
      [
        "PLANIFICATION",
        "Planification",
        "GAGNE"
      ],
      [
        "ENTREE_FORMATION",
        "Entrée en formation",
        "EN_FORMATION"
      ],
      [
        "FIN_FORMATION",
        "Fin de formation",
        "TERMINE"
      ],
      [
        "FACTURE",
        "Facturé",
        "FACTURE"
      ],
      [
        "PERDU",
        "Perdu",
        "PERDU"
      ]
    ]
  },
  "POEI": {
    "champ": "etapePoei",
    "libelleChamp": "Étape POEI",
    "vue": "Pipeline POEI",
    "icone": "IconBriefcase",
    "etapes": [
      [
        "OFFRE_REPEREE",
        "Offre d'emploi repérée",
        "PROSPECTION"
      ],
      [
        "ENTREPRISE_CONTACTEE",
        "Entreprise contactée",
        "PROSPECTION"
      ],
      [
        "RDV_PLANIFIE",
        "RDV planifié",
        "PROSPECTION"
      ],
      [
        "BESOIN_VALIDE",
        "Besoin de recrutement validé",
        "PROPOSITION"
      ],
      [
        "MONTAGE_FINANCEMENT",
        "Montage du financement",
        "PROPOSITION"
      ],
      [
        "GAGNE",
        "Gagné (accord)",
        "GAGNE"
      ],
      [
        "SOURCING",
        "Sourcing et présélection",
        "GAGNE"
      ],
      [
        "ENTREE_FORMATION",
        "Entrée en formation",
        "EN_FORMATION"
      ],
      [
        "FIN_FORMATION",
        "Fin de formation",
        "TERMINE"
      ],
      [
        "EMBAUCHES_CONFIRMEES",
        "Embauches confirmées",
        "TERMINE"
      ],
      [
        "FACTURE",
        "Facturé",
        "FACTURE"
      ],
      [
        "PERDU",
        "Perdu",
        "PERDU"
      ]
    ]
  },
  "APPEL_OFFRES": {
    "champ": "etapeAo",
    "libelleChamp": "Étape Appel d'offres",
    "vue": "Pipeline Appels d'offres",
    "icone": "IconGavel",
    "etapes": [
      [
        "REPERE",
        "Repéré (score TENDERA)",
        "PROSPECTION"
      ],
      [
        "GO_NO_GO",
        "Go / No go",
        "PROSPECTION"
      ],
      [
        "EN_REDACTION",
        "En rédaction",
        "PROPOSITION"
      ],
      [
        "DEPOSE",
        "Déposé",
        "PROPOSITION"
      ],
      [
        "ATTENTE_RESULTAT",
        "En attente du résultat",
        "PROPOSITION"
      ],
      [
        "GAGNE",
        "Gagné",
        "GAGNE"
      ],
      [
        "ENTREE_FORMATION",
        "Entrée en formation",
        "EN_FORMATION"
      ],
      [
        "FIN_FORMATION",
        "Fin de formation",
        "TERMINE"
      ],
      [
        "FACTURE",
        "Facturé",
        "FACTURE"
      ],
      [
        "PERDU",
        "Perdu",
        "PERDU"
      ],
      [
        "NO_GO",
        "No go",
        "PERDU"
      ]
    ]
  },
  "RECONVERSION_VAE": {
    "champ": "etapeReconversion",
    "libelleChamp": "Étape Reconversion-VAE",
    "vue": "Pipeline Reconversion-VAE",
    "icone": "IconArrowsExchange",
    "etapes": [
      [
        "LEAD",
        "Lead entrant",
        "PROSPECTION"
      ],
      [
        "PREMIER_ECHANGE",
        "Premier échange",
        "PROSPECTION"
      ],
      [
        "RDV_DIAGNOSTIC",
        "RDV diagnostic planifié",
        "PROSPECTION"
      ],
      [
        "PROJET_VALIDE",
        "Projet validé",
        "PROPOSITION"
      ],
      [
        "FINANCEMENT_IDENTIFIE",
        "Financement identifié",
        "PROPOSITION"
      ],
      [
        "DOSSIER_DEPOSE",
        "Dossier de financement déposé",
        "PROPOSITION"
      ],
      [
        "GAGNE",
        "Gagné",
        "GAGNE"
      ],
      [
        "ENTREE_FORMATION",
        "Entrée en formation / accompagnement",
        "EN_FORMATION"
      ],
      [
        "FIN_FORMATION",
        "Fin de formation",
        "TERMINE"
      ],
      [
        "CERTIFIE",
        "Certifié",
        "TERMINE"
      ],
      [
        "FACTURE",
        "Facturé",
        "FACTURE"
      ],
      [
        "PERDU",
        "Perdu",
        "PERDU"
      ]
    ]
  }
};
