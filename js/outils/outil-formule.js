// Outil « on tape quelques valeurs, la formule s'applique » : décrit entièrement par le catalogue.
class OutilFormule extends Outil {
  constructor(definition, sources) {
    super(definition, sources);
    this.formulaire = creer("form", { attributs: { novalidate: "" } });
    this.formulaire.addEventListener("submit", (e) => e.preventDefault());
    this.formulaire.addEventListener("input", () => this.calculer());

    const champs = creer("div", { classe: "champs" });
    for (const champ of definition.champs) {
      const label = creer("label", { html: champ.libelle });
      if (champ.facultatif) label.append(" ", creer("span", { classe: "facultatif", texte: "(facultatif)" }));
      const input = creer("input", {
        attributs: { name: champ.nom, inputmode: "decimal", autocomplete: "off" },
      });
      if (champ.defaut) input.value = champ.defaut;
      label.append(input);
      champs.append(label);
    }
    this.formulaire.append(champs);

    for (const { source, libelle } of definition.reprendre ?? []) {
      const bouton = creer("button", {
        classe: "reprendre",
        html: libelle,
        attributs: { type: "button", "data-source": source, disabled: "" },
      });
      bouton.addEventListener("click", () => sources.reprendre(source, this.formulaire));
      this.formulaire.append(bouton);
    }

    this.saisie.append(this.formulaire);
    this.vider();
  }

  calculer() {
    let valeurs;
    try {
      valeurs = this.#lireChamps();
    } catch (erreur) {
      return this.afficherErreur(erreur.message);
    }
    if (valeurs === null) return this.vider();

    try {
      this.resultat.replaceChildren(...this.definition.resultats.map((resultat) => this.#rendre(resultat, valeurs)));
    } catch (erreur) {
      this.afficherErreur(erreur.message);
    }
  }

  #rendre(resultat, valeurs) {
    if (resultat.verdict) {
      const conclusion = resultat.verdict(valeurs);
      return conclusion ? Outil.verdict(conclusion.niveau, conclusion.texte) : "";
    }
    const nombre = resultat.calcul(valeurs);
    if (nombre === null) return "";
    const valeur = resultat.formater ? resultat.formater(nombre) : `${f(nombre)}${resultat.unite ?? ""}`;
    return Outil.ligneResultat(resultat.nom, resultat.detail?.(valeurs), valeur);
  }

  // null tant qu'un champ obligatoire est vide : on attend plutôt que d'afficher une erreur.
  // Un champ facultatif vide vaut null.
  #lireChamps() {
    const valeurs = {};
    const facultatifs = new Set(this.definition.champs.filter((c) => c.facultatif).map((c) => c.nom));
    for (const input of this.formulaire.querySelectorAll("input")) {
      const valeur = Nombre.lire(input.value);
      if (valeur === null && !facultatifs.has(input.name)) return null;
      valeurs[input.name] = valeur;
    }
    return valeurs;
  }
}
