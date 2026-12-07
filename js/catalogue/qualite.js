const PAGE_QUALITE = {
  id: "qualite",
  titre: "Indicateurs qualité",
  outils: [
    {
      id: "ecart-type",
      type: "serie",
      titre: "Écart-type et coefficient de variation",
      motsCles: "s écart-type expérimental CV coefficient de variation fidélité moyenne dispersion",
      source: "serie-qualite",
      indicateurs: ["n", "moyenne", "ecartType", "cv"],
      formules: [
        M.formule(
          M.i("s"), M.o("="),
          M.racine(M.fraction(M.ligne(M.somme(), M.exposant(M.parentheses(M.yi, M.o("−"), M.ybarre), M.n(2))), M.ligne(M.i("n"), M.o("−"), M.n(1)))),
        ),
        M.formule(M.t("CV"), M.o("="), M.fraction(M.i("s"), M.ybarre), M.o("×"), M.n(100)),
      ],
      aide: "<var>s</var> : dispersion absolue des valeurs. <var>ȳ</var> : moyenne arithmétique. × 100 : résultat en pourcentage.",
    },
    {
      id: "cv",
      type: "formule",
      titre: "CV à partir de s et ȳ connus",
      motsCles: "coefficient de variation pourcentage",
      formules: [M.formule(M.t("CV"), M.o("="), M.fraction(M.i("s"), M.ybarre), M.o("×"), M.n(100))],
      champs: [
        { nom: "ecartType", libelle: "Écart-type <var>s</var>" },
        { nom: "moyenne", libelle: "Moyenne <var>ȳ</var>" },
      ],
      reprendre: [{ source: "serie-qualite", libelle: "Reprendre <var>s</var> et <var>ȳ</var> de la série" }],
      resultats: [
        {
          nom: "CV",
          unite: " %",
          calcul: (v) => Indicateurs.coefficientVariation(v.ecartType, v.moyenne),
          detail: (v) => `${f(v.ecartType)} / ${f(v.moyenne)} × 100`,
        },
      ],
    },
    {
      id: "biais",
      type: "formule",
      titre: "Biais et biais relatif",
      motsCles: "justesse erreur systématique ȳ yref pourcentage",
      formules: [
        M.formule(M.t("biais"), M.o("="), M.ybarre, M.o("−"), M.yref),
        M.formule(M.t("biais relatif"), M.o("="), M.fraction(M.ligne(M.ybarre, M.o("−"), M.yref), M.yref), M.o("×"), M.n(100)),
      ],
      champs: [
        { nom: "moyenne", libelle: "Moyenne mesurée <var>ȳ</var>" },
        { nom: "reference", libelle: "Valeur de référence <var>y<sub>ref</sub></var>" },
      ],
      reprendre: [{ source: "serie-qualite", libelle: "Reprendre <var>ȳ</var> de la série" }],
      resultats: [
        {
          nom: "Biais",
          calcul: (v) => Indicateurs.biais(v.moyenne, v.reference),
          detail: (v) => `${f(v.moyenne)} − ${f(v.reference)}`,
        },
        {
          nom: "Biais relatif",
          unite: " %",
          calcul: (v) => Indicateurs.biaisRelatif(v.moyenne, v.reference),
          detail: (v) => `(${f(v.moyenne)} − ${f(v.reference)}) / ${f(v.reference)} × 100`,
        },
      ],
    },
    {
      id: "recouvrement",
      type: "formule",
      titre: "Taux de recouvrement",
      motsCles: "R rendement ajout dosé quantité retrouvée ajoutée",
      formules: [M.formule(M.i("R"), M.o("="), M.fraction(M.t("quantité retrouvée"), M.t("quantité ajoutée")), M.o("×"), M.n(100))],
      champs: [
        { nom: "retrouvee", libelle: "Quantité retrouvée" },
        { nom: "ajoutee", libelle: "Quantité ajoutée" },
      ],
      resultats: [
        {
          nom: "R",
          unite: " %",
          calcul: (v) => Indicateurs.tauxRecouvrement(v.retrouvee, v.ajoutee),
          detail: (v) => `${f(v.retrouvee)} / ${f(v.ajoutee)} × 100`,
        },
      ],
    },
    {
      id: "sensibilite",
      type: "formule",
      titre: "Sensibilité",
      motsCles: "S delta signal grandeur mesurée pente",
      formules: [
        M.formule(
          M.i("S"), M.o("="),
          M.fraction(M.ligne(M.i("Δ"), M.t("signal")), M.ligne(M.i("Δ"), M.t("grandeur mesurée"))),
          M.o("="),
          M.fraction(
            M.ligne(M.indice(M.t("signal"), M.n(2)), M.o("−"), M.indice(M.t("signal"), M.n(1))),
            M.ligne(M.indice(M.i("x"), M.n(2)), M.o("−"), M.indice(M.i("x"), M.n(1))),
          ),
        ),
      ],
      aide: "Sur une droite d'étalonnage, la sensibilité est la pente : voir l'outil Droite d'étalonnage.",
      champs: [
        { nom: "grandeur1", libelle: "Grandeur <var>x<sub>1</sub></var>" },
        { nom: "signal1", libelle: "Signal 1" },
        { nom: "grandeur2", libelle: "Grandeur <var>x<sub>2</sub></var>" },
        { nom: "signal2", libelle: "Signal 2" },
      ],
      resultats: [
        {
          nom: "S",
          calcul: (v) => Indicateurs.sensibilite(v.signal1, v.signal2, v.grandeur1, v.grandeur2),
          detail: (v) => `(${f(v.signal2)} − ${f(v.signal1)}) / (${f(v.grandeur2)} − ${f(v.grandeur1)})`,
        },
      ],
    },
    {
      id: "etalonnage",
      type: "etalonnage",
      titre: "Droite d'étalonnage",
      motsCles: "régression pente ordonnée r2 sensibilité écart-type résiduel courbe",
      source: "etalonnage",
      formules: [M.formule(M.i("y"), M.o("="), M.i("a"), M.i("x"), M.o("+"), M.i("b"))],
      aide: "Une ligne par étalon : la concentration puis le signal, séparés par une tabulation, un espace ou un point-virgule.",
    },
    {
      id: "ld-lq",
      type: "formule",
      titre: "Limites de détection et de quantification",
      motsCles: "LD LQ limite détection quantification sigma pente blancs",
      formules: [
        M.formule(M.t("LD"), M.o("="), M.fraction(M.ligne(M.n("3,3"), M.o("×"), M.i("σ")), M.t("pente"))),
        M.formule(M.t("LQ"), M.o("="), M.fraction(M.ligne(M.n(10), M.o("×"), M.i("σ")), M.t("pente"))),
      ],
      aide: "<var>σ</var> : écart-type des blancs, ou écart-type résiduel <var>s<sub>y/x</sub></var> de la droite. LD et LQ sont dans l'unité de la grandeur mesurée.",
      champs: [
        { nom: "sigma", libelle: "Écart-type <var>σ</var>" },
        { nom: "pente", libelle: "Pente" },
      ],
      reprendre: [{ source: "etalonnage", libelle: "Reprendre <var>s<sub>y/x</sub></var> et la pente de l'étalonnage" }],
      resultats: [
        {
          nom: "LD",
          calcul: (v) => Indicateurs.limiteDetection(v.sigma, v.pente),
          detail: (v) => `3,3 × ${f(v.sigma)} / ${f(v.pente)}`,
        },
        {
          nom: "LQ",
          calcul: (v) => Indicateurs.limiteQuantification(v.sigma, v.pente),
          detail: (v) => `10 × ${f(v.sigma)} / ${f(v.pente)}`,
        },
      ],
    },
  ],
};
