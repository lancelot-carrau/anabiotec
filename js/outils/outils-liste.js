// Base des outils qui partent d'une liste de mesures collée.
class OutilListe extends Outil {
  static MINIMUM = 2;

  constructor(definition, sources) {
    super(definition, sources);
    this.zoneTexte(
      { libelle: "Vos mesures, une par ligne (copiées depuis Excel ou tapées)", placeholder: "10,12\n10,08\n10,15\n10,11\n10,09" },
      (texte) => this.#calculer(texte),
    );
    this.vider();
  }

  #calculer(texte) {
    try {
      const valeurs = Nombre.lireListe(texte);
      if (valeurs.length === 0) return this.#effacer(() => this.vider());
      if (valeurs.length < this.constructor.MINIMUM) {
        throw new Error(`Il faut au moins ${this.constructor.MINIMUM} mesures.`);
      }
      this.afficher(valeurs);
    } catch (erreur) {
      this.#effacer(() => this.afficherErreur(erreur.message));
    }
  }

  #effacer(afficherEtat) {
    afficherEtat();
    if (this.definition.source) this.sources.publier(this.definition.source, null);
  }
}

const INDICATEURS_SERIE = {
  n: { libelle: "Nombre de mesures <var>n</var>", valeur: (serie) => String(serie.n) },
  moyenne: { libelle: "Moyenne <var>ȳ</var>", valeur: (serie) => f(serie.moyenne) },
  ecartType: { libelle: "Écart-type expérimental <var>s</var>", valeur: (serie) => f(serie.ecartType) },
  cv: {
    libelle: "Coefficient de variation CV",
    valeur: (serie) => (serie.moyenne === 0 ? "moyenne nulle" : `${f(serie.coefficientVariation)} %`),
  },
  uA: { libelle: "Incertitude de type A <var>u<sub>A</sub></var>", valeur: (serie) => f(serie.incertitudeTypeA) },
};

// Affiche les indicateurs demandés par le catalogue (n, ȳ, s, CV, uA).
class OutilSerie extends OutilListe {
  afficher(valeurs) {
    const serie = new Serie(valeurs);
    const liste = creer("dl", { classe: "indicateurs" });
    for (const cle of this.definition.indicateurs) {
      const indicateur = INDICATEURS_SERIE[cle];
      const bloc = creer("div");
      bloc.append(creer("dt", { html: indicateur.libelle }), creer("dd", { texte: indicateur.valeur(serie) }));
      liste.append(bloc);
    }
    this.resultat.replaceChildren(liste);
    this.sources.publier(this.definition.source, { moyenne: serie.moyenne, ecartType: serie.ecartType, n: serie.n });
  }
}

// Erreur aléatoire : écart de chaque mesure à la moyenne.
class OutilEcarts extends OutilListe {
  afficher(valeurs) {
    const serie = new Serie(valeurs);
    const signe = (ecart) => (ecart > 0 ? `+${f(ecart)}` : f(ecart));

    const tableau = creer("table", { classe: "tableau-ecarts" });
    tableau.innerHTML = "<thead><tr><th scope=\"col\">Mesure <var>y<sub>i</sub></var></th><th scope=\"col\">Erreur aléatoire <var>y<sub>i</sub></var> − <var>ȳ</var></th></tr></thead>";
    const corps = creer("tbody");
    for (const { valeur, ecart } of serie.ecartsAleatoires) {
      const ligne = creer("tr");
      ligne.append(creer("td", { texte: f(valeur) }), creer("td", { texte: signe(ecart) }));
      corps.append(ligne);
    }
    tableau.append(corps);

    this.resultat.replaceChildren(Outil.ligneResultat("ȳ", null, f(serie.moyenne)), tableau);
    this.sources.publier(this.definition.source, { moyenne: serie.moyenne });
  }
}

const CONCLUSIONS = {
  [Verdict.CONSERVEE]: { niveau: "ok", texte: (y) => `${f(y)} est conservée : pas de valeur aberrante.` },
  [Verdict.DOUTEUSE]: { niveau: "attention", texte: (y) => `${f(y)} est douteuse (au-delà du seuil 5 %) : vérifiez-la ; on la garde si aucune erreur n'est trouvée.` },
  [Verdict.ABERRANTE]: { niveau: "alerte", texte: (y) => `${f(y)} est aberrante (au-delà du seuil 1 %) : on l'élimine.` },
};

// Erreur grossière : tests de Grubbs et de Dixon sur la même série.
class OutilAberrants extends OutilListe {
  static MINIMUM = 3;

  afficher(valeurs) {
    const tests = new TestsAberrants(valeurs);
    this.resultat.replaceChildren(
      this.#bloc("Test de Grubbs", "G", () => tests.grubbs()),
      this.#bloc("Test de Dixon", null, () => tests.dixon()),
    );
  }

  // Chaque test peut échouer seul (n hors table) sans masquer l'autre.
  #bloc(titre, symbole, executer) {
    const bloc = creer("section", { classe: "test" });
    bloc.append(creer("h3", { texte: titre }));
    try {
      const r = executer();
      const nom = symbole ?? r.rapport;
      bloc.append(
        creer("p", { classe: "detail", texte: `Valeur suspecte : ${f(r.suspecte)}` }),
        Outil.ligneResultat(nom, null, f(r.statistique)),
        creer("p", { classe: "detail", texte: `Valeurs critiques : ${f(r.critiques[0])} à 5 %, ${f(r.critiques[1])} à 1 %` }),
        Outil.verdict(CONCLUSIONS[r.verdict].niveau, CONCLUSIONS[r.verdict].texte(r.suspecte)),
      );
    } catch (erreur) {
      bloc.append(creer("p", { classe: "message-erreur", texte: erreur.message }));
    }
    return bloc;
  }
}
