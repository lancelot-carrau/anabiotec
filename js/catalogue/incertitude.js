const FORMULE_LECTURES = M.formule(
  M.ligne(M.i("u"), M.parentheses(M.ligne(M.i("n"), M.t(" lectures")))), M.o("="), M.racine(M.i("n")), M.o("×"), M.i("u"),
);

// u pour une lecture, puis pour n lectures (√n × u) quand la grandeur est lue plusieurs fois.
function resultatsLectures(uneLecture, detail) {
  return [
    { nom: "u (1 lecture)", calcul: uneLecture, detail },
    {
      nom: "u (n lectures)",
      calcul: (v) => (v.lectures === 1 ? null : Incertitudes.pourLectures(uneLecture(v), v.lectures)),
      detail: (v) => `√${f(v.lectures)} × ${f(uneLecture(v))}`,
    },
  ];
}

const PAGE_INCERTITUDE = {
  id: "incertitude",
  titre: "Incertitude de mesure",
  outils: [
    {
      id: "type-a",
      type: "serie",
      titre: "Incertitude de type A",
      motsCles: "uA moyenne écart-type expérimental s racine n statistique répétées",
      source: "serie-incertitude",
      indicateurs: ["n", "moyenne", "ecartType", "uA"],
      formules: [
        M.formule(M.ybarre, M.o("="), M.fraction(M.n(1), M.i("n")), M.somme(), M.yi),
        M.formule(
          M.i("s"), M.o("="),
          M.racine(M.fraction(M.n(1), M.ligne(M.i("n"), M.o("−"), M.n(1))), M.somme(), M.exposant(M.parentheses(M.yi, M.o("−"), M.ybarre), M.n(2))),
        ),
        M.formule(M.indice(M.i("u"), M.i("A")), M.o("="), M.fraction(M.i("s"), M.racine(M.i("n")))),
      ],
    },
    {
      id: "type-a-direct",
      type: "formule",
      titre: "uA à partir de s et n connus",
      motsCles: "incertitude type A racine",
      formules: [M.formule(M.indice(M.i("u"), M.i("A")), M.o("="), M.fraction(M.i("s"), M.racine(M.i("n"))))],
      champs: [
        { nom: "ecartType", libelle: "Écart-type <var>s</var>" },
        { nom: "n", libelle: "Nombre de mesures <var>n</var>" },
      ],
      reprendre: [{ source: "serie-incertitude", libelle: "Reprendre <var>s</var> et <var>n</var> de la série" }],
      resultats: [
        {
          nom: "uA",
          calcul: (v) => Incertitudes.typeA(v.ecartType, v.n),
          detail: (v) => `${f(v.ecartType)} / √${f(v.n)}`,
        },
      ],
    },
    {
      id: "repetabilite",
      type: "formule",
      titre: "Résultat d'une seule mesure",
      motsCles: "répétabilité mesure unique u = s écart-type",
      formules: [M.formule(M.u(M.indice(M.i("y"), M.t("répétabilité"))), M.o("="), M.i("s"))],
      aide: "On ne fait qu'une mesure : son incertitude de répétabilité est l'écart-type <var>s</var> obtenu lors d'une étude préalable (pas <var>s</var> / √<var>n</var>).",
      champs: [{ nom: "ecartType", libelle: "Écart-type de répétabilité <var>s</var>" }],
      reprendre: [{ source: "serie-incertitude", libelle: "Reprendre <var>s</var> de la série" }],
      resultats: [
        {
          nom: "u(y répétabilité)",
          calcul: (v) => v.ecartType,
          detail: () => "s",
        },
      ],
    },
    {
      id: "certificat",
      type: "formule",
      titre: "Type B : certificat d'étalonnage",
      motsCles: "incertitude élargie U facteur k certificat",
      formules: [M.formule(M.i("u"), M.o("="), M.fraction(M.i("U"), M.i("k"))), FORMULE_LECTURES],
      aide: "Le certificat donne l'incertitude élargie <var>U</var> et son facteur <var>k</var> (souvent <var>k</var> = 2). <var>n</var> : nombre de lectures de l'instrument.",
      champs: [
        { nom: "incertitudeElargie", libelle: "Incertitude élargie <var>U</var>" },
        { nom: "k", libelle: "Facteur d'élargissement <var>k</var>", defaut: "2" },
        { nom: "lectures", libelle: "Nombre de lectures <var>n</var>", defaut: "1" },
      ],
      resultats: resultatsLectures(
        (v) => Incertitudes.certificat(v.incertitudeElargie, v.k),
        (v) => `${f(v.incertitudeElargie)} / ${f(v.k)}`,
      ),
    },
    {
      id: "verrerie",
      type: "formule",
      titre: "Type B : tolérance de la verrerie",
      motsCles: "pipette fiole burette tolérance t racine 6 loi triangulaire",
      formules: [M.formule(M.i("u"), M.o("="), M.fraction(M.i("t"), M.racine(M.n(6)))), FORMULE_LECTURES],
      aide: "Tolérance ± <var>t</var> gravée sur la pipette ou la fiole (par exemple ± 0,03 mL). <var>n</var> : nombre de lectures ; une pipette utilisée deux fois compte 2.",
      champs: [
        { nom: "tolerance", libelle: "Tolérance <var>t</var>" },
        { nom: "lectures", libelle: "Nombre de lectures <var>n</var>", defaut: "1" },
      ],
      resultats: resultatsLectures(
        (v) => Incertitudes.toleranceVerrerie(v.tolerance),
        (v) => `${f(v.tolerance)} / √6`,
      ),
    },
    {
      id: "rectangulaire",
      type: "formule",
      titre: "Type B : limites ± a sans autre information",
      motsCles: "demi-étendue a racine 3 loi rectangulaire uniforme",
      formules: [M.formule(M.i("u"), M.o("="), M.fraction(M.i("a"), M.racine(M.n(3)))), FORMULE_LECTURES],
      aide: "<var>n</var> : nombre de lectures. Une burette se lit deux fois (zéro puis volume versé) : <var>n</var> = 2.",
      champs: [
        { nom: "demiEtendue", libelle: "Demi-étendue <var>a</var>" },
        { nom: "lectures", libelle: "Nombre de lectures <var>n</var>", defaut: "1" },
      ],
      resultats: resultatsLectures(
        (v) => Incertitudes.limitesRectangulaires(v.demiEtendue),
        (v) => `${f(v.demiEtendue)} / √3`,
      ),
    },
    {
      id: "resolution",
      type: "formule",
      titre: "Type B : résolution d'un afficheur",
      motsCles: "balance afficheur numérique résolution d racine 12 graduation",
      formules: [M.formule(M.i("u"), M.o("="), M.fraction(M.i("d"), M.racine(M.n(12)))), FORMULE_LECTURES],
      aide: "<var>d</var> : le plus petit écart affiché (0,1 mg pour une balance qui affiche 12,3456 g). <var>n</var> : nombre de lectures ; une pesée avec tare compte 2 lectures.",
      champs: [
        { nom: "pas", libelle: "Résolution <var>d</var>" },
        { nom: "lectures", libelle: "Nombre de lectures <var>n</var>", defaut: "1" },
      ],
      resultats: resultatsLectures(
        (v) => Incertitudes.resolution(v.pas),
        (v) => `${f(v.pas)} / √12`,
      ),
    },
    {
      id: "temperature",
      type: "formule",
      titre: "Type B : écart de température",
      motsCles: "température dilatation beta volume delta thêta",
      formules: [
        M.formule(M.i("u"), M.o("="), M.fraction(M.ligne(M.i("β"), M.o("×"), M.i("V"), M.o("×"), M.i("Δθ")), M.racine(M.n(3)))),
        M.formule(M.i("Δθ"), M.o("="), M.indice(M.i("θ"), M.t("haute")), M.o("−"), M.indice(M.i("θ"), M.t("basse"))),
        FORMULE_LECTURES,
      ],
      aide: "<var>β</var> : coefficient de dilatation du liquide en °C⁻¹ (eau : 0,00021 ou 2,1e-4). Le résultat est dans l'unité de <var>V</var>. <var>n</var> : nombre de lectures.",
      champs: [
        { nom: "beta", libelle: "Coefficient <var>β</var>" },
        { nom: "volume", libelle: "Volume <var>V</var>" },
        { nom: "temperatureHaute", libelle: "Température la plus haute (°C)" },
        { nom: "temperatureBasse", libelle: "Température la plus basse (°C)" },
        { nom: "lectures", libelle: "Nombre de lectures <var>n</var>", defaut: "1" },
      ],
      resultats: [
        {
          nom: "Δθ",
          unite: " °C",
          calcul: (v) => Incertitudes.ecartTemperature(v.temperatureHaute, v.temperatureBasse),
          detail: (v) => `${f(v.temperatureHaute)} − ${f(v.temperatureBasse)}`,
        },
        ...resultatsLectures(
          (v) => Incertitudes.temperature(v.beta, v.volume, v.temperatureHaute, v.temperatureBasse),
          (v) => `${f(v.beta)} × ${f(v.volume)} × ${f(Incertitudes.ecartTemperature(v.temperatureHaute, v.temperatureBasse))} / √3`,
        ),
      ],
    },
    {
      id: "composee-additive",
      type: "composee",
      modele: "additif",
      titre: "Incertitude composée : modèle additif",
      motsCles: "composée somme différence variance addition soustraction uc",
      source: "composee-additive",
      formules: [
        M.formule(M.uc, M.o("="), M.racine(...[1, 2, 3].flatMap((i) => [M.indice(M.i("n"), M.n(i)), M.o("×"), M.exposant(M.u(M.indice(M.i("x"), M.n(i))), M.n(2)), M.o("+")]), M.o("…"))),
      ],
      aide: "Pour un résultat obtenu par sommes ou différences (y = x₁ + x₂ − x₃…). On additionne les variances. <var>u(x<sub>i</sub>)</var> : incertitude d'une seule lecture ; <var>n<sub>i</sub></var> : nombre de lectures de cette source.",
    },
    {
      id: "composee-multiplicative",
      type: "composee",
      modele: "multiplicatif",
      titre: "Incertitude composée : modèle multiplicatif",
      motsCles: "composée produit quotient variance relative multiplication division uc/y",
      source: "composee-multiplicative",
      formules: [
        M.formule(
          M.fraction(M.uc, M.i("y")), M.o("="),
          M.racine(
            ...[1, 2, 3].flatMap((i) => [
              M.indice(M.i("n"), M.n(i)), M.o("×"),
              M.exposant(M.parentheses(M.fraction(M.u(M.indice(M.i("x"), M.n(i))), M.indice(M.i("x"), M.n(i)))), M.n(2)), M.o("+"),
            ]),
            M.o("…"),
          ),
        ),
      ],
      aide: "Pour un résultat obtenu par produits ou quotients (y = x₁ × x₂ / x₃…). On additionne les variances relatives. <var>n<sub>i</sub></var> : nombre de lectures de la source.",
    },
    {
      id: "elargie",
      type: "formule",
      titre: "Incertitude élargie",
      motsCles: "U facteur k élargissement expression du résultat intervalle 95 %",
      formules: [M.formule(M.ligne(M.i("U"), M.parentheses(M.i("y"))), M.o("="), M.i("k"), M.o("×"), M.uc)],
      aide: "Avec <var>k</var> = 2, l'intervalle <var>y</var> ± <var>U</var> contient la valeur vraie avec environ 95 % de confiance.",
      champs: [
        { nom: "incertitudeComposee", libelle: "Incertitude composée <var>u<sub>c</sub>(y)</var>" },
        { nom: "k", libelle: "Facteur d'élargissement <var>k</var>", defaut: "2" },
      ],
      reprendre: [
        { source: "composee-additive", libelle: "Reprendre <var>u<sub>c</sub></var> du modèle additif" },
        { source: "composee-multiplicative", libelle: "Reprendre <var>u<sub>c</sub></var> du modèle multiplicatif" },
      ],
      resultats: [
        {
          nom: "U(y)",
          calcul: (v) => Incertitudes.elargie(v.incertitudeComposee, v.k),
          detail: (v) => `${f(v.k)} × ${f(v.incertitudeComposee)}`,
        },
      ],
    },
  ],
};
