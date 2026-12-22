"""Génère un aperçu HTML des mails d'un pipeline, remplis avec un exemple fictif.
Usage : python3 scripts/31_apercu_mails.py  -> docs/apercus/mails_inter.html
Les textes viennent de docs/mails_inter_proposition.md (source unique)."""
import html, re, pathlib

RACINE = pathlib.Path(__file__).resolve().parent.parent
SRC = RACINE / "docs/mails_inter_proposition.md"
OUT = RACINE / "docs/apercus/mails_inter.html"

# Exemple fictif (contact TEST) + données réelles du catalogue (HT 300, session Paris)
EXEMPLE = {
    "Civilité": "Madame", "Prénom": "Alice", "Nom": "Durand (TEST)",
    "Entreprise": "TEST Formulaire SARL", "OPCO": "OPCO 2i",
    "Formation": "⟦https://esmeexed.github.io/Catalogue_Inter_2027/programmes/HT-300.pdf|Maîtrisez l'environnement des postes HTB⟧", "Code formation": "HT 300",
    "Durée": "4 jours (28 h)", "Prix inter": "3 600 €",
    "Date début": "mardi 14 décembre 2027", "Date fin": "vendredi 17 décembre 2027",
    "Lieu": "Paris", "Salle": "[salle à préciser]", "Créneau": "journée",
    "Formateur": "[formateur à préciser]", "Nb participants": "3", "Montant": "10 800 €",
    "Réf. devis": "DEV-TEST-0001", "Conseiller": "Camille Bernard (TEST)", "Fonction": "Conseillère formation", "fonction": "conseillère formation",
    "Tél. conseiller": "[téléphone du conseiller]", "Poste": "Responsable maintenance",
    "Secteur": "Production d'électricité",
    "Prochaines sessions": "- Paris : du 31 mai au 3 juin 2027 (12 places)\n- Lyon : du 30 novembre au 3 décembre 2027 (12 places)\n- Paris : du 14 au 17 décembre 2027 (12 places)",
    "Lien programme": "⟦https://esmeexed.github.io/Catalogue_Inter_2027/programmes/HT-300.pdf|programme HT 300 (PDF)⟧", "Lien catalogue": "⟦https://esmeexed.github.io/Catalogue_Inter_2027/|catalogue 2027⟧",
    "Lien RDV": "⟦https://bookings.cloud.microsoft/|réserver un créneau⟧", "Domaine": "énergies & services",
    "Formations proposées": "- HT 300 · ⟦https://esmeexed.github.io/Catalogue_Inter_2027/programmes/HT-300.pdf|Maîtrisez l'environnement des postes HTB⟧ (4 jours) · prochaine session : Paris, 31 mai 2027\n- HT 200 · ⟦https://esmeexed.github.io/Catalogue_Inter_2027/programmes/HT-200.pdf|Concevez des installations électriques HTA/BT⟧ (3 jours) · prochaine session : Paris, 9 février 2027\n- SGRID 100 · ⟦https://esmeexed.github.io/Catalogue_Inter_2027/programmes/SGRID-100.pdf|Smart Grids : construire les réseaux de demain⟧ (1 jour) · prochaine session : Paris, 18 février 2027", "Lien simulateur": "[lien du simulateur]", "Lien questionnaire": "[lien du questionnaire]",
}

# Exemple « particulier » pour les mails *_DE, *_SAL, *_AUT, *_PART
PARTICULIERS = {
    "DE": {"Civilité": "Monsieur", "Prénom": "Karim", "Nom": "Benali (TEST)", "Entreprise": "particulier, demandeur d'emploi", "Financeur": "France Travail"},
    "SAL": {"Civilité": "Madame", "Prénom": "Julie", "Nom": "Martin (TEST)", "Entreprise": "particulier, salariée", "Financeur": "votre employeur"},
    "AUT": {"Civilité": "Monsieur", "Prénom": "Paul", "Nom": "Leroy (TEST)", "Entreprise": "particulier, indépendant", "Financeur": "votre fonds de formation"},
    "PART": {"Civilité": "Monsieur", "Prénom": "Karim", "Nom": "Benali (TEST)", "Entreprise": "particulier, demandeur d'emploi", "Financeur": "France Travail", "Montant": "3 600 €"},
}
ELIGIBLE_CPF = False  # HT 300 n'est pas éligible au CPF : les lignes [si CPF] sont retirées
VALEURS = dict(EXEMPLE)

def remplir(t):
    return re.sub(r"\{([^}]+)\}", lambda m: VALEURS.get(m.group(1), m.group(0)), t)

def md_inline(t):
    t = html.escape(t)
    t = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", t)
    # ⟦url|texte⟧ : lien cliquable (nom de la formation, programme, catalogue, RDV)
    return re.sub(r"⟦([^|⟧]+)\|([^⟧]+)⟧", r'<a href="\1" target="_blank" rel="noopener">\2</a>', t)

def corps_html(lignes):
    out, liste = [], []
    para = []
    def flush_para():
        if para: out.append("<p>" + "<br>".join(para) + "</p>"); para.clear()
    def flush_liste():
        if liste: out.append("<ul>" + "".join(f"<li>{x}</li>" for x in liste) + "</ul>"); liste.clear()
    lignes = [l for l in lignes if ELIGIBLE_CPF or not l.startswith("[si CPF]")]
    lignes = [l.replace("[si CPF] ", "") for l in lignes]
    lignes = [x for l in lignes for x in remplir(l).split("\n")]
    for l in lignes:
        if not l.strip():
            flush_para(); flush_liste()
        elif l.startswith("- "):
            flush_para(); liste.append(md_inline(remplir(l[2:])))
        else:
            flush_liste(); para.append(md_inline(remplir(l)))
    flush_para(); flush_liste()
    return "".join(out)

def lire_mails():
    mails, etape, quand = [], None, ""
    lignes = SRC.read_text(encoding="utf-8").splitlines()
    i = 0
    while i < len(lignes):
        l = lignes[i]
        m = re.match(r"## ([A-Z0-9_]+) · (.+)", l)
        if m: etape = (m.group(1), m.group(2))
        if l.startswith("**Quand :**"): quand = l.split(":**", 1)[1].strip()
        if l.startswith("**Objet :**") and etape:
            objet = l.split(":**", 1)[1].strip()
            j = i + 1
            while j < len(lignes) and not lignes[j].startswith(">"): j += 1
            corps = []
            while j < len(lignes) and lignes[j].startswith(">"):
                corps.append(lignes[j][1:].lstrip() if lignes[j] != ">" else ""); j += 1
            mails.append((etape[0], etape[1], quand, objet, corps)); i = j; continue
        i += 1
    return mails

CSS = """
:root{color-scheme:light dark}
nav{display:flex;flex-wrap:wrap;gap:6px;max-width:760px;margin:0 0 24px}
nav a{font-size:13px;padding:6px 10px;border-radius:6px;background:#fff;border:1px solid #e5e7eb;color:#3730a3;text-decoration:none}
body{font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;background:#f3f4f6;margin:0;padding:24px;color:#1f2937}
h1{font-size:22px;margin:0 0 4px} .intro{color:#4b5563;margin:0 0 24px;max-width:760px}
.mail{background:#fff;border:1px solid #e5e7eb;border-radius:10px;max-width:760px;margin:0 0 28px;overflow:hidden}
.bandeau{background:#eef2ff;padding:8px 16px;font-size:13px;color:#3730a3}
.bandeau b{font-weight:600}
.entete{padding:14px 16px;border-bottom:1px solid #e5e7eb;font-size:14px}
.entete div{margin:2px 0} .entete .lbl{color:#6b7280;display:inline-block;width:52px}
.objet{font-size:17px;font-weight:600;margin-top:6px!important}
.corps{padding:8px 16px 16px;font-size:15px;line-height:1.55}
.corps a{color:#1d4ed8}
.corps ul{margin:4px 0 12px 20px;padding:0}
.brouillon{display:inline-block;background:#fef3c7;color:#92400e;border-radius:4px;padding:1px 6px;font-size:12px;margin-left:6px}
"""

def main():
    mails = lire_mails()
    blocs, liens = [], []
    for code, etape, quand, objet, corps in mails:
        VALEURS.clear(); VALEURS.update(EXEMPLE)
        suffixe = code.rsplit("_", 1)[-1]
        VALEURS.update(PARTICULIERS.get(suffixe, {}))
        liens.append(f'<a href="#{code}">{html.escape(code.replace("INTER_MAIL_", "Mail ").replace("_", "-"))}</a>')
        blocs.append(f"""<div class="mail" id="{code}">
<div class="bandeau"><b>{html.escape(code)}</b> · étape « {html.escape(etape)} » · {html.escape(quand)}</div>
<div class="entete">
<div><span class="lbl">De :</span> {html.escape(EXEMPLE['Conseiller'])} (sa boîte mail)<span class="brouillon">Envoi automatique</span></div>
<div><span class="lbl">À :</span> {html.escape(EXEMPLE['Prénom'])} {html.escape(EXEMPLE['Nom'])} · {html.escape(EXEMPLE['Entreprise'])}</div>
<div class="objet">{md_inline(re.sub(r"⟦[^|⟧]+\|([^⟧]+)⟧", r"\1", remplir(objet)))}</div>
</div>
<div class="corps">{corps_html(corps)}</div>
</div>""")
    page = f"""<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Aperçu des mails – Pipeline Inter</title>
<meta name="claude:search" content="Aperçu des mails automatiques du pipeline Inter d'un centre de formation, présentés comme dans une boîte de réception. Chaque mail montre son étape, son objet et son texte rempli avec un exemple fictif. Versions pour les entreprises et pour les particuliers.">
<style>{CSS}</style></head><body>
<h1>Aperçu des mails – Pipeline Inter</h1>
<p class="intro">Exemple fictif : Madame Alice Durand (TEST), responsable maintenance, entreprise TEST Formulaire SARL, 3 participants à la formation HT 300, session à Paris du 14 au 17 décembre 2027. Les textes entre crochets [ ] sont des informations encore vides dans la fiche. Aucun mail n'a été envoyé.</p>
<nav>{''.join(liens)}</nav>
{''.join(blocs)}
</body></html>"""
    OUT.write_text(page, encoding="utf-8")
    print(f"{len(mails)} mails -> {OUT}")

if __name__ == "__main__":
    main()
