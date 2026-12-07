// Colonnes de saisie selon le modèle : l'additif n'a besoin que de u(xi).
const MODELES_COMPOSEE = {
  additif: {
    colonnes: [{ nom: "incertitude", libelle: "u(x<sub>i</sub>)" }],
  },
  multiplicatif: {
    colonnes: [
      { nom: "valeur", libelle: "Valeur x<sub>i</sub>" },
      { nom: "incertitude", libelle: "u(x<sub>i</sub>)" },
    ],
  },
};

class OutilComposee extends Outil {
  static LIGNES_INITIALES = 3;

  constructor(definition, sources) {
    super(definition, sources);
    this.modele = MODELES_COMPOSEE[definition.modele];
    this.formulaire = creer("form", { attributs: { novalidate: "" } });
    this.formulaire.addEventListener("submit", (e) => e.preventDefault());
    this.formulaire.addEventListener("input", () => this.calculer());

    this.corps = creer("tbody");
    const tableau = creer("table", { classe: "tableau-sources" });
    const entetes = this.modele.colonnes.map((c) => `<th scope="col">${c.libelle}</th>`).join("");
    tableau.innerHTML = `<thead><tr><th scope="col">Source (facultatif)</th>${entetes}<th><span class="visuellement-cache">Retirer</span></th></tr></thead>`;
    tableau.append(this.corps);

    const ajouter = creer("button", { classe: "reprendre", texte: "Ajouter une source", attributs: { type: "button" } });
    ajouter.addEventListener("click", () => this.#ajouterLigne().querySelector("input").focus());
    this.formulaire.append(tableau, ajouter);

    if (definition.modele === "multiplicatif") {
      const label = creer("label", { classe: "champ-resultat", html: "Valeur du résultat <var>y</var> (pour obtenir <var>u<sub>c</sub>(y)</var>)" });
      label.append(creer("input", { attributs: { name: "resultat", inputmode: "decimal", autocomplete: "off" } }));
      this.formulaire.append(label);
    }

    for (let i = 0; i < OutilComposee.LIGNES_INITIALES; i++) this.#ajouterLigne();
    this.saisie.append(this.formulaire);
    this.vider();
  }

  #ajouterLigne() {
    const ligne = creer("tr");
    const numero = this.corps.children.length + 1;
    const nom = creer("td");
    nom.append(creer("input", { attributs: { "aria-label": `Nom de la source ${numero}`, autocomplete: "off", placeholder: `x${numero}` } }));
    ligne.append(nom);
    for (const colonne of this.modele.colonnes) {
      const cellule = creer("td");
      cellule.append(creer("input", {
        attributs: { "data-colonne": colonne.nom, inputmode: "decimal", autocomplete: "off", "aria-label": `${colonne.libelle.replace(/<[^>]+>/g, "")}, source ${numero}` },
      }));
      ligne.append(cellule);
    }
    const retirer = creer("button", { classe: "retirer", texte: "×", attributs: { type: "button", "aria-label": `Retirer la source ${numero}` } });
    retirer.addEventListener("click", () => {
      ligne.remove();
      this.calculer();
    });
    const cellule = creer("td");
    cellule.append(retirer);
    ligne.append(cellule);
    this.corps.append(ligne);
    return ligne;
  }

  calculer() {
    try {
      const sources = this.#lireSources();
      if (sources.length === 0) return this.#effacer(() => this.vider());
      this.#afficher(sources);
    } catch (erreur) {
      this.#effacer(() => this.afficherErreur(erreur.message));
    }
  }

  // Une ligne vide est ignorée ; une ligne entamée doit être complète.
  #lireSources() {
    const sources = [];
    [...this.corps.rows].forEach((ligne, index) => {
      const entrees = [...ligne.querySelectorAll("[data-colonne]")];
      const valeurs = Object.fromEntries(entrees.map((e) => [e.dataset.colonne, Nombre.lire(e.value)]));
      const remplies = Object.values(valeurs).filter((v) => v !== null).length;
      if (remplies === 0) return;
      if (remplies < entrees.length) throw new Error(`Ligne ${index + 1} : complétez toutes les valeurs.`);
      sources.push(valeurs);
    });
    return sources;
  }

  #afficher(sources) {
    if (this.definition.modele === "additif") return this.#afficherAdditif(sources);
    this.#afficherMultiplicatif(sources);
  }

  #afficherAdditif(sources) {
    const incertitudes = sources.map((s) => s.incertitude);
    const uc = Incertitudes.composeeAdditive(incertitudes);
    const detail = `√(${incertitudes.map((u) => `${f(u)}²`).join(" + ")})`;
    this.resultat.replaceChildren(Outil.ligneResultat("uc(y)", detail, f(uc)));
    this.sources.publier(this.definition.source, { incertitudeComposee: uc });
  }

  #afficherMultiplicatif(sources) {
    const relative = Incertitudes.composeeRelative(sources);
    const detail = `√(${sources.map((s) => `(${f(s.incertitude)} / ${f(s.valeur)})²`).join(" + ")})`;
    const lignes = [
      Outil.ligneResultat("uc(y) / y", detail, f(relative)),
      Outil.ligneResultat("uc(y) / y × 100", null, `${f(relative * 100)} %`),
    ];
    const resultat = Nombre.lire(this.formulaire.elements.resultat.value);
    if (resultat === null) {
      lignes.push(creer("p", { classe: "detail", texte: "Saisissez y pour obtenir uc(y) en valeur absolue." }));
      this.sources.publier(this.definition.source, null);
    } else {
      const uc = relative * Math.abs(resultat);
      lignes.push(Outil.ligneResultat("uc(y)", `${f(relative)} × ${f(Math.abs(resultat))}`, f(uc)));
      this.sources.publier(this.definition.source, { incertitudeComposee: uc });
    }
    this.resultat.replaceChildren(...lignes);
  }

  #effacer(afficherEtat) {
    afficherEtat();
    this.sources.publier(this.definition.source, null);
  }
}
