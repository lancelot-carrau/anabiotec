// Cours « La chromatographie » (BTSa ANABIOTEC).

const tR = (indice) => M.indice(M.i("t"), indice === undefined ? M.i("R") : M.ligne(M.i("R"), M.n(indice)));
const largeur = (indice) => M.indice(M.i("w"), indice === undefined ? M.n("1/2") : M.ligne(M.n("1/2"), M.parentheses(M.n(indice))));

// Tableau « Qualité de la séparation » du cours.
function verdictResolution(resolution) {
  if (resolution < 1) {
    return { niveau: "alerte", texte: "Séparation insuffisante : pics chevauchants, intégration fausse, dosage non fiable." };
  }
  if (resolution < 1.4) {
    return { niveau: "attention", texte: "Séparation acceptable : exploitable pour des pics d'aires comparables." };
  }
  if (resolution <= 1.6) {
    return { niveau: "ok", texte: "Séparation optimale : à la ligne de base, sans temps d'analyse excessif." };
  }
  if (resolution <= 2) {
    return { niveau: "ok", texte: "Bonne séparation, au-delà de l'optimum (1,4 à 1,6)." };
  }
  return { niveau: "attention", texte: "Séparation excessive : parfaite, mais temps d'analyse et solvant gaspillés." };
}

// Tableau « h = H / dp » du cours.
function verdictColonne(hauteurReduite) {
  if (hauteurReduite <= 2) return { niveau: "ok", texte: "Colonne excellente." };
  if (hauteurReduite <= 3) return { niveau: "ok", texte: "Colonne en bon état, usage courant normal." };
  if (hauteurReduite <= 4) return { niveau: "attention", texte: "Début de dégradation, ou conditions de mesure défavorables." };
  return { niveau: "alerte", texte: "Colonne dégradée." };
}

const plateauxDe = (v) => Chromatographie.nombrePlateaux(v.tempsRetention, v.largeur);
// L en cm, H en µm : 1 cm = 10 000 µm
const hauteurPlateauDe = (v) => Chromatographie.hauteurPlateau(v.longueur * 10000, plateauxDe(v));

const PAGE_CHROMATOGRAMME = {
  id: "chromatogramme",
  titre: "Lire un chromatogramme",
  outils: [
    {
      id: "rapport-frontal",
      type: "formule",
      titre: "Rapport frontal Rf (CCM)",
      motsCles: "Rf rapport frontal CCM couche mince plaque front du solvant migration qualitative",
      formules: [M.formule(M.indice(M.i("R"), M.i("f")), M.o("="), M.fraction(M.i("d"), M.i("D")))],
      aide: "<var>d</var> : distance parcourue par le soluté ; <var>D</var> : distance parcourue par le front du solvant, depuis la ligne de dépôt. 0 &lt; <var>R</var><sub>f</sub> &lt; 1, sans unité. Un <var>R</var><sub>f</sub> faible signale un soluté fortement retenu (affinité pour la plaque) ; proche de 1, un soluté entraîné avec le front (affinité pour le solvant).",
      champs: [
        { nom: "distanceSolute", libelle: "Distance du soluté <var>d</var>" },
        { nom: "distanceFront", libelle: "Distance du front <var>D</var>" },
      ],
      resultats: [
        {
          nom: "Rf",
          calcul: (v) => Chromatographie.rapportFrontal(v.distanceSolute, v.distanceFront),
          detail: (v) => `${f(v.distanceSolute)} / ${f(v.distanceFront)}`,
        },
      ],
    },
    {
      id: "plateaux",
      type: "formule",
      titre: "Efficacité : nombre de plateaux N",
      motsCles: "efficacité nombre de plateaux théoriques N largeur mi-hauteur HEPT hauteur plateau H colonne état dp h",
      formules: [
        M.formule(M.i("N"), M.o("="), M.n("5,54"), M.o("×"), M.exposant(M.parentheses(M.fraction(tR(), largeur())), M.n(2))),
        M.formule(M.i("H"), M.o("="), M.fraction(M.i("L"), M.i("N"))),
        M.formule(M.i("h"), M.o("="), M.fraction(M.i("H"), M.indice(M.i("d"), M.i("p")))),
      ],
      aide: "<var>t</var><sub>R</sub> et <var>w</var><sub>1/2</sub> dans la même unité. Mesurer sur un pic bien symétrique et bien retenu (<var>k</var> &gt; 2), au débit optimum. Comparez des <var>N</var> totaux d'une technique à l'autre, pas des <var>N</var>/<var>L</var>.",
      champs: [
        { nom: "tempsRetention", libelle: "Temps de rétention <var>t</var><sub>R</sub>" },
        { nom: "largeur", libelle: "Largeur à mi-hauteur <var>w</var><sub>1/2</sub>" },
        { nom: "longueur", libelle: "Longueur de colonne <var>L</var> (cm)", facultatif: true },
        { nom: "diametre", libelle: "Diamètre des particules <var>d</var><sub>p</sub> (µm)", facultatif: true },
      ],
      resultats: [
        {
          nom: "N",
          calcul: plateauxDe,
          detail: (v) => `5,54 × (${f(v.tempsRetention)} / ${f(v.largeur)})²`,
        },
        {
          nom: "N/L",
          unite: " plateaux par mètre",
          calcul: (v) => (v.longueur === null ? null : plateauxDe(v) / (v.longueur / 100)),
          detail: (v) => `${f(plateauxDe(v))} / ${f(v.longueur / 100)} m`,
        },
        {
          nom: "H",
          unite: " µm",
          calcul: (v) => (v.longueur === null ? null : hauteurPlateauDe(v)),
          detail: (v) => `${f(v.longueur * 10000)} µm / ${f(plateauxDe(v))}`,
        },
        {
          nom: "h",
          calcul: (v) => (v.longueur === null || v.diametre === null ? null : Chromatographie.hauteurReduite(hauteurPlateauDe(v), v.diametre)),
          detail: (v) => `${f(hauteurPlateauDe(v))} / ${f(v.diametre)}`,
        },
        {
          verdict: (v) => (v.longueur === null || v.diametre === null
            ? null
            : verdictColonne(Chromatographie.hauteurReduite(hauteurPlateauDe(v), v.diametre))),
        },
      ],
    },
    {
      id: "resolution-pics",
      type: "formule",
      titre: "Résolution R entre deux pics",
      motsCles: "résolution séparation deux pics temps de rétention largeur mi-hauteur insuffisante acceptable optimale excessive",
      formules: [
        M.formule(M.i("R"), M.o("="), M.n("1,18"), M.o("×"), M.fraction(M.ligne(tR(2), M.o("−"), tR(1)), M.ligne(largeur(1), M.o("+"), largeur(2)))),
      ],
      aide: "Rapport entre l'écart des temps de rétention et la largeur moyenne des pics. Temps et largeurs dans la même unité.",
      champs: [
        { nom: "tempsRetention1", libelle: "<var>t</var><sub>R1</sub> (pic 1)" },
        { nom: "tempsRetention2", libelle: "<var>t</var><sub>R2</sub> (pic 2)" },
        { nom: "largeur1", libelle: "<var>w</var><sub>1/2</sub> du pic 1" },
        { nom: "largeur2", libelle: "<var>w</var><sub>1/2</sub> du pic 2" },
      ],
      resultats: [
        {
          nom: "R",
          calcul: (v) => Chromatographie.resolution(v.tempsRetention1, v.tempsRetention2, v.largeur1, v.largeur2),
          detail: (v) => `1,18 × (${f(v.tempsRetention2)} − ${f(v.tempsRetention1)}) / (${f(v.largeur1)} + ${f(v.largeur2)})`,
        },
        { verdict: (v) => verdictResolution(Chromatographie.resolution(v.tempsRetention1, v.tempsRetention2, v.largeur1, v.largeur2)) },
      ],
    },
    {
      id: "retention-selectivite",
      type: "formule",
      titre: "Facteur de rétention k et sélectivité α",
      motsCles: "facteur de rétention k capacité temps mort t0 sélectivité alpha",
      formules: [
        M.formule(M.i("k"), M.o("="), M.fraction(M.ligne(tR(), M.o("−"), M.indice(M.i("t"), M.n(0))), M.indice(M.i("t"), M.n(0)))),
        M.formule(M.i("α"), M.o("="), M.fraction(M.indice(M.i("k"), M.n(2)), M.indice(M.i("k"), M.n(1)))),
      ],
      aide: "<var>t</var><sub>0</sub> : temps mort, temps de sortie d'un composé non retenu. Le pic 2 est le plus retenu, donc α ≥ 1.",
      champs: [
        { nom: "tempsMort", libelle: "Temps mort <var>t</var><sub>0</sub>" },
        { nom: "tempsRetention1", libelle: "<var>t</var><sub>R1</sub> (pic 1)" },
        { nom: "tempsRetention2", libelle: "<var>t</var><sub>R2</sub> (pic 2)" },
      ],
      resultats: [
        {
          nom: "k1",
          calcul: (v) => Chromatographie.facteurRetention(v.tempsRetention1, v.tempsMort),
          detail: (v) => `(${f(v.tempsRetention1)} − ${f(v.tempsMort)}) / ${f(v.tempsMort)}`,
        },
        {
          nom: "k2",
          calcul: (v) => Chromatographie.facteurRetention(v.tempsRetention2, v.tempsMort),
          detail: (v) => `(${f(v.tempsRetention2)} − ${f(v.tempsMort)}) / ${f(v.tempsMort)}`,
        },
        {
          nom: "α",
          calcul: (v) => Chromatographie.selectivite(
            Chromatographie.facteurRetention(v.tempsRetention1, v.tempsMort),
            Chromatographie.facteurRetention(v.tempsRetention2, v.tempsMort),
          ),
          detail: () => "k2 / k1",
        },
      ],
    },
    {
      id: "equation-resolution",
      type: "formule",
      titre: "Équation de résolution : sur quoi agir ?",
      motsCles: "équation de résolution purnell leviers efficacité sélectivité rétention améliorer séparation",
      formules: [
        M.formule(
          M.i("R"), M.o("="),
          M.fraction(M.racine(M.i("N")), M.n(4)), M.o("×"),
          M.fraction(M.ligne(M.i("α"), M.o("−"), M.n(1)), M.i("α")), M.o("×"),
          M.fraction(M.i("k"), M.ligne(M.i("k"), M.o("+"), M.n(1))),
        ),
      ],
      aide: "Trois leviers indépendants. Efficacité <var>N</var> : colonne plus longue, particules plus fines, débit optimal ; levier lent, quadrupler <var>N</var> ne fait que doubler <var>R</var>. Sélectivité α : changer la nature de la phase, l'éluant, le pH ou la température ; le levier le plus puissant. Rétention <var>k</var> : diminuer la force éluante de la phase mobile ; efficace tant que <var>k</var> &lt; 5.",
      champs: [
        { nom: "plateaux", libelle: "Nombre de plateaux <var>N</var>" },
        { nom: "selectivite", libelle: "Sélectivité α" },
        { nom: "retention", libelle: "Facteur de rétention <var>k</var>" },
      ],
      resultats: [
        {
          nom: "Efficacité √N / 4",
          calcul: (v) => Chromatographie.facteursResolution(v.plateaux, v.selectivite, v.retention).efficacite,
        },
        {
          nom: "Sélectivité (α − 1) / α",
          calcul: (v) => Chromatographie.facteursResolution(v.plateaux, v.selectivite, v.retention).selectivite,
        },
        {
          nom: "Rétention k / (k + 1)",
          calcul: (v) => Chromatographie.facteursResolution(v.plateaux, v.selectivite, v.retention).retention,
        },
        {
          nom: "R",
          calcul: (v) => Chromatographie.resolutionPurnell(v.plateaux, v.selectivite, v.retention),
        },
        { verdict: (v) => verdictResolution(Chromatographie.resolutionPurnell(v.plateaux, v.selectivite, v.retention)) },
      ],
    },
    {
      id: "coefficient-partage",
      type: "formule",
      titre: "Coefficient de partage K",
      motsCles: "coefficient de partage K phase stationnaire phase mobile Cs Cm équilibre",
      formules: [M.formule(M.i("K"), M.o("="), M.fraction(M.indice(M.i("C"), M.i("s")), M.indice(M.i("C"), M.i("m"))))],
      aide: "<var>C</var><sub>s</sub> : concentration dans la phase stationnaire ; <var>C</var><sub>m</sub> : dans la phase mobile. Sans unité. Deux solutés ne se séparent que si leurs coefficients de partage sont différents.",
      champs: [
        { nom: "stationnaire", libelle: "<var>C</var><sub>s</sub> (phase stationnaire)" },
        { nom: "mobile", libelle: "<var>C</var><sub>m</sub> (phase mobile)" },
      ],
      resultats: [
        {
          nom: "K",
          calcul: (v) => Chromatographie.coefficientPartage(v.stationnaire, v.mobile),
          detail: (v) => `${f(v.stationnaire)} / ${f(v.mobile)}`,
        },
        {
          verdict: (v) => (v.stationnaire === 0
            ? { niveau: "attention", texte: "K = 0 : aucune affinité pour la phase stationnaire, le composé sort au temps mort." }
            : null),
        },
      ],
    },
  ],
};

const PAGE_QUANTITATIF = {
  id: "quantitatif",
  titre: "Exploitation quantitative",
  outils: [
    {
      id: "un-etalon",
      type: "formule",
      titre: "Étalonnage externe à un seul étalon",
      motsCles: "étalonnage externe corrélation directe un étalon aire du pic concentration échantillon",
      formules: [
        M.formule(
          M.indice(M.parentheses(M.indice(M.i("C"), M.t("esp"))), M.t("éch")), M.o("="),
          M.fraction(M.indice(M.parentheses(M.indice(M.i("A"), M.t("esp"))), M.t("éch")), M.indice(M.parentheses(M.indice(M.i("A"), M.t("esp"))), M.t("ét"))),
          M.o("×"), M.indice(M.parentheses(M.indice(M.i("C"), M.t("esp"))), M.t("ét")),
        ),
      ],
      aide: "Deux chromatographies dans des conditions identiques, avec le même volume injecté (boucle calibrée) : l'une avec l'étalon, l'autre avec l'échantillon. Le coefficient de réponse et le volume s'éliminent. Suppose une réponse linéaire passant par 0.",
      champs: [
        { nom: "aireEchantillon", libelle: "Aire du pic, échantillon" },
        { nom: "aireEtalon", libelle: "Aire du pic, étalon" },
        { nom: "concentrationEtalon", libelle: "Concentration de l'étalon" },
      ],
      resultats: [
        {
          nom: "C(éch)",
          calcul: (v) => Chromatographie.concentrationUnEtalon(v.aireEchantillon, v.aireEtalon, v.concentrationEtalon),
          detail: (v) => `${f(v.aireEchantillon)} / ${f(v.aireEtalon)} × ${f(v.concentrationEtalon)}`,
        },
      ],
    },
    {
      id: "droite-etalonnage-chromato",
      type: "etalonnage",
      titre: "Droite d'étalonnage et dosage",
      motsCles: "corrélation indirecte droite d'étalonnage gamme aire du pic concentration échantillon dosage",
      source: "etalonnage-chromatographie",
      formules: [
        M.formule(M.i("A"), M.o("="), M.i("a"), M.i("C"), M.o("+"), M.i("b")),
        M.formule(M.indice(M.i("C"), M.t("éch")), M.o("="), M.fraction(M.ligne(M.indice(M.i("A"), M.t("éch")), M.o("−"), M.i("b")), M.i("a"))),
      ],
      aide: "Gamme d'étalonnage : 4 à 5 solutions de concentrations connues et croissantes, encadrant la concentration attendue. Une ligne par étalon : la concentration puis l'aire du pic.",
      dosage: { libelle: "Aire du pic de l'échantillon (facultatif)" },
    },
  ],
};
