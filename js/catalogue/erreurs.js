const PAGE_ERREURS = {
  id: "erreurs",
  titre: "Erreurs de mesure",
  outils: [
    {
      id: "erreur-mesure",
      type: "formule",
      titre: "Erreur de mesure",
      motsCles: "E yi yref valeur mesurée référence écart",
      formules: [M.formule(M.i("E"), M.o("="), M.yi, M.o("−"), M.yref)],
      champs: [
        { nom: "mesure", libelle: "Valeur mesurée <var>y<sub>i</sub></var>" },
        { nom: "reference", libelle: "Valeur de référence <var>y<sub>ref</sub></var>" },
      ],
      resultats: [
        {
          nom: "E",
          calcul: (v) => Indicateurs.erreurMesure(v.mesure, v.reference),
          detail: (v) => `${f(v.mesure)} − ${f(v.reference)}`,
        },
      ],
    },
    {
      id: "erreur-aleatoire",
      type: "ecarts",
      titre: "Erreur aléatoire",
      motsCles: "moyenne yi - ȳ dispersion répétabilité écart à la moyenne",
      source: "serie-erreurs",
      formules: [
        M.formule(M.ybarre, M.o("="), M.fraction(M.n(1), M.i("n")), M.somme(), M.yi),
        M.formule(M.t("erreur aléatoire"), M.o("="), M.yi, M.o("−"), M.ybarre),
      ],
      aide: "Collez toutes les mesures : le site calcule la moyenne puis l'écart de chaque mesure à cette moyenne.",
    },
    {
      id: "erreur-systematique",
      type: "formule",
      titre: "Erreur systématique : le biais",
      motsCles: "biais justesse ȳ yref moyenne référence",
      formules: [M.formule(M.t("biais"), M.o("="), M.ybarre, M.o("−"), M.yref)],
      champs: [
        { nom: "moyenne", libelle: "Moyenne des mesures <var>ȳ</var>" },
        { nom: "reference", libelle: "Valeur de référence <var>y<sub>ref</sub></var>" },
      ],
      reprendre: [{ source: "serie-erreurs", libelle: "Reprendre <var>ȳ</var> de l'erreur aléatoire" }],
      resultats: [
        {
          nom: "Biais",
          calcul: (v) => Indicateurs.biais(v.moyenne, v.reference),
          detail: (v) => `${f(v.moyenne)} − ${f(v.reference)}`,
        },
      ],
    },
    {
      id: "erreur-grossiere",
      type: "formule",
      titre: "Erreur grossière : valeur attendue et valeur réelle",
      motsCles: "grossière attendue réelle trop éloignée tolérance faute",
      formules: [
        M.formule(
          M.t("écart"), M.o("="),
          M.ligne(M.o("|"), M.t("valeur réelle"), M.o("−"), M.t("valeur attendue"), M.o("|")),
        ),
      ],
      aide: "Si l'écart dépasse ce que vous acceptez, la mesure est entachée d'une erreur grossière : on la refait.",
      champs: [
        { nom: "attendue", libelle: "Valeur attendue" },
        { nom: "reelle", libelle: "Valeur réelle (obtenue)" },
        { nom: "tolerance", libelle: "Écart maximal accepté" },
      ],
      resultats: [
        {
          nom: "Écart",
          calcul: (v) => Math.abs(v.reelle - v.attendue),
          detail: (v) => `|${f(v.reelle)} − ${f(v.attendue)}|`,
        },
        {
          verdict: (v) => {
            const ecart = Math.abs(v.reelle - v.attendue);
            return ecart > v.tolerance
              ? { niveau: "alerte", texte: `Erreur grossière : l'écart dépasse ${f(v.tolerance)}. Vérifiez le mode opératoire et refaites la mesure.` }
              : { niveau: "ok", texte: `Pas d'erreur grossière : l'écart reste inférieur ou égal à ${f(v.tolerance)}.` };
          },
        },
      ],
    },
    {
      id: "grubbs-dixon",
      type: "aberrants",
      titre: "Tests de Grubbs et de Dixon",
      motsCles: "erreur grossière valeur aberrante suspecte douteuse grubbs dixon test statistique",
      formules: [
        M.formule(
          M.i("G"), M.o("="),
          M.fraction(M.ligne(M.o("|"), M.indice(M.i("y"), M.t("suspecte")), M.o("−"), M.ybarre, M.o("|")), M.i("s")),
        ),
        M.formule(
          M.indice(M.i("r"), M.n(10)), M.o("="),
          M.fraction(
            M.ligne(M.indice(M.i("x"), M.n(2)), M.o("−"), M.indice(M.i("x"), M.n(1))),
            M.ligne(M.indice(M.i("x"), M.i("n")), M.o("−"), M.indice(M.i("x"), M.n(1))),
          ),
        ),
      ],
      aide: "Valeurs classées par ordre croissant pour Dixon. Comparaison aux valeurs critiques à 5 % et 1 % : au-delà de 5 % la valeur est douteuse, au-delà de 1 % elle est aberrante.",
    },
  ],
};
