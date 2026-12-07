function creer(balise, { classe, texte, html, attributs } = {}) {
  const element = document.createElement(balise);
  if (classe) element.className = classe;
  if (texte !== undefined) element.textContent = texte;
  if (html !== undefined) element.innerHTML = html;
  for (const [nom, valeur] of Object.entries(attributs ?? {})) element.setAttribute(nom, valeur);
  return element;
}

// Remplit les champs nommés d'un formulaire puis relance son calcul.
function remplirFormulaire(formulaire, valeurs) {
  for (const [champ, valeur] of Object.entries(valeurs)) {
    const input = formulaire.elements[champ];
    if (input) input.value = Nombre.formaterPrecis(valeur);
  }
  formulaire.dispatchEvent(new Event("input"));
}

// Coque commune : titre, théorie (formules et aide) à gauche, saisie et résultats à droite.
class Outil {
  constructor(definition, sources) {
    this.definition = definition;
    this.sources = sources;
    this.element = creer("article", { classe: "outil", attributs: { id: definition.id, tabindex: "-1" } });
    this.element.append(creer("h2", { classe: "outil-titre", texte: definition.titre }));

    const grille = creer("div", { classe: "outil-grille" });
    const theorie = creer("div", { classe: "outil-theorie", html: definition.formules.join("") });
    if (definition.aide) theorie.append(creer("p", { classe: "aide", html: definition.aide }));

    this.saisie = creer("div", { classe: "outil-saisie" });
    this.resultat = creer("div", { classe: "outil-resultat", attributs: { "aria-live": "polite" } });
    const pratique = creer("div", { classe: "outil-pratique" });
    pratique.append(this.saisie, this.resultat);
    grille.append(theorie, pratique);
    this.element.append(grille);
  }

  afficherErreur(message) {
    this.resultat.replaceChildren(creer("p", { classe: "message-erreur", texte: message }));
  }

  // Ligne « nom = détail = valeur », la valeur en grand.
  static ligneResultat(nom, detail, valeur) {
    const ligne = creer("p", { classe: "ligne-resultat" });
    const texte = detail ? `${nom} = ${detail} =` : `${nom} =`;
    ligne.append(creer("span", { classe: "detail", texte }), " ", creer("strong", { texte: valeur }));
    return ligne;
  }

  static verdict(niveau, texte) {
    return creer("p", { classe: `verdict verdict-${niveau}`, texte });
  }

  // Zone de texte pour coller une série depuis Excel ; appelle surSaisie à chaque frappe.
  zoneTexte({ libelle, placeholder, lignes = 7 }, surSaisie) {
    const id = `${this.definition.id}-donnees`;
    const zone = creer("textarea", {
      attributs: { id, rows: lignes, spellcheck: "false", placeholder },
    });
    zone.addEventListener("input", () => surSaisie(zone.value));
    this.saisie.append(creer("label", { texte: libelle, attributs: { for: id } }), zone);
    return zone;
  }

  vider() {
    this.resultat.replaceChildren(creer("p", { classe: "attente", texte: "Le résultat s'affiche ici dès que les données sont saisies." }));
  }
}
