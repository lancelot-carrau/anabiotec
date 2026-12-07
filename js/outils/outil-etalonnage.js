class OutilEtalonnage extends Outil {
  constructor(definition, sources) {
    super(definition, sources);
    this.graphique = new Graphique();
    this.texte = "";
    this.zoneTexte(
      { libelle: "Points d'étalonnage : concentration puis signal", placeholder: "0\t0,002\n2\t0,105\n4\t0,201\n6\t0,309\n8\t0,398" },
      (texte) => {
        this.texte = texte;
        this.calculer();
      },
    );
    if (definition.dosage) this.#ajouterChampDosage(definition.dosage);
    this.saisie.append(this.graphique.svg);
    this.vider();
  }

  // Signal de l'échantillon, pour lire sa concentration sur la droite.
  #ajouterChampDosage({ libelle }) {
    const label = creer("label", { classe: "champ-resultat", html: libelle });
    this.signalEchantillon = creer("input", { attributs: { inputmode: "decimal", autocomplete: "off" } });
    this.signalEchantillon.addEventListener("input", () => this.calculer());
    label.append(this.signalEchantillon);
    this.saisie.append(label);
  }

  calculer() {
    try {
      const points = this.#lirePoints(this.texte);
      if (points.length === 0) return this.#effacer(() => this.vider());
      this.#afficher(new Etalonnage(points));
    } catch (erreur) {
      this.#effacer(() => this.afficherErreur(erreur.message));
    }
  }

  #lirePoints(texte) {
    const lignes = texte.split("\n").map((l) => l.trim()).filter((l) => l !== "");
    const points = [];
    lignes.forEach((ligne, index) => {
      const colonnes = ligne.split(/[\t; ]+/);
      const estEntete = index === 0 && colonnes.every((c) => !/\d/.test(c));
      if (estEntete) return;
      if (colonnes.length !== 2) {
        throw new Error(`Ligne ${index + 1} : il faut exactement deux valeurs (concentration et signal).`);
      }
      points.push({ x: Nombre.lire(colonnes[0]), y: Nombre.lire(colonnes[1]) });
    });
    return points;
  }

  #afficher(etalonnage) {
    const liste = creer("dl", { classe: "indicateurs" });
    const lignes = [
      ["Pente <var>a</var> (sensibilité)", f(etalonnage.pente)],
      ["Ordonnée à l'origine <var>b</var>", f(etalonnage.ordonnee)],
      ["Coefficient de détermination <var>R²</var>", Nombre.formaterPrecis(etalonnage.r2)],
      ["Écart-type résiduel <var>s<sub>y/x</sub></var>", f(etalonnage.ecartTypeResiduel)],
    ];
    for (const [libelle, valeur] of lignes) {
      const bloc = creer("div");
      bloc.append(creer("dt", { html: libelle }), creer("dd", { texte: valeur }));
      liste.append(bloc);
    }
    this.resultat.replaceChildren(liste);
    this.graphique.tracer(etalonnage, this.#doser(etalonnage));
    this.sources.publier(this.definition.source, { sigma: etalonnage.ecartTypeResiduel, pente: etalonnage.pente });
  }

  // Lit la concentration de l'échantillon sur la droite ; null si aucun signal n'est saisi.
  #doser(etalonnage) {
    const signal = this.signalEchantillon ? Nombre.lire(this.signalEchantillon.value) : null;
    if (signal === null) return null;
    const concentration = etalonnage.grandeurPour(signal);
    this.resultat.append(
      Outil.ligneResultat("C(éch)", `(${f(signal)} − ${f(etalonnage.ordonnee)}) / ${f(etalonnage.pente)}`, f(concentration)),
    );
    return { x: concentration, y: signal };
  }

  #effacer(afficherEtat) {
    afficherEtat();
    this.graphique.vider();
    this.sources.publier(this.definition.source, null);
  }
}
