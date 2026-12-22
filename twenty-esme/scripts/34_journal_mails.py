#!/usr/bin/env python3
"""Journal des mails automatiques (idempotent, ne supprime rien).

Objet « Envoi de mail » : une ligne par mail prévu, envoyé, bloqué ou annulé,
reliée à l'opportunité et au contact. C'est là qu'on voit ce qui est parti et pourquoi un mail
n'est pas parti (ex. « Ne plus contacter », pas de consentement, mode test).
Remplit aussi LIEN_CATALOGUE_GENERAL avec le catalogue Inter 2027 s'il est vide.
Usage : python3 scripts/34_journal_mails.py
"""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from lib.metadata import Metadata, opts  # noqa: E402
from lib.twenty import Twenty  # noqa: E402

CATALOGUE = "https://esmeexed.github.io/Catalogue_Inter_2027/"


def main() -> int:
    tw = Twenty()
    m = Metadata(tw)
    m.ensure_object("envoiMail", "envoisMail", "Envoi de mail", "Envois de mails", "IconMailForward",
                    "Journal des mails automatiques : prévus, envoyés, bloqués ou annulés")
    o = "envoiMail"
    m.ensure_field(o, "statut", "SELECT", "Statut", icon="IconProgressCheck",
                   options=opts(("A_ENVOYER", "À envoyer"), ("ENVOYE", "Envoyé"), ("BLOQUE", "Bloqué"),
                                ("ANNULE", "Annulé")),
                   default="'A_ENVOYER'")
    m.ensure_options(o, "statut", [("BROUILLON", "Brouillon à relire"), ("A_ENVOYER", "À envoyer"), ("ENVOYE", "Envoyé"),
                                   ("BLOQUE", "Bloqué"), ("ANNULE", "Annulé")])
    m.ensure_field(o, "declencheur", "TEXT", "Déclencheur", icon="IconBolt",
                   description="Étape du pipeline ou relance qui a déclenché le mail")
    m.ensure_field(o, "codeMail", "TEXT", "Modèle de mail", icon="IconTemplate", description="Ex. INTER_MAIL_1_DE")
    m.ensure_field(o, "motif", "TEXT", "Motif (si bloqué ou annulé)", icon="IconAlertTriangle")
    m.ensure_field(o, "destinataire", "TEXT", "Destinataire", icon="IconAt")
    m.ensure_field(o, "objet", "TEXT", "Objet", icon="IconMail")
    m.ensure_field(o, "corps", "TEXT", "Corps (HTML)", icon="IconFileText")
    m.ensure_field(o, "dateEnvoiPrevue", "DATE_TIME", "Envoi prévu le", icon="IconCalendarTime")
    m.ensure_field(o, "dateEnvoi", "DATE_TIME", "Envoyé le", icon="IconSend")
    m.ensure_field(o, "modeTest", "BOOLEAN", "Mode test", icon="IconFlask", default=False)
    m.ensure_relation(o, "affaire", "Opportunité", "opportunity", "envoisMail", "Mails automatiques",
                      icon="IconTargetArrow", target_icon="IconMailForward")
    m.ensure_relation(o, "contact", "Contact", "person", "envoisMail", "Mails automatiques",
                      icon="IconUser", target_icon="IconMailForward")
    m.ensure_relation(o, "candidature", "Candidature", "candidature", "envoisMail", "Mails automatiques",
                      icon="IconFileCv", target_icon="IconMailForward")
    print("\n".join(m.log))

    rows = tw.get("/rest/parametres", params={"filter": "name[eq]:LIEN_CATALOGUE_GENERAL"})["data"]["parametres"]
    if rows and not (rows[0].get("valeur") or "").strip():
        tw.patch(f"/rest/parametres/{rows[0]['id']}", {"valeur": CATALOGUE})
        print(f"~ LIEN_CATALOGUE_GENERAL = {CATALOGUE}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
