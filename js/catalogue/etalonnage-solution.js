const PAGE_ETALONNAGE_SOLUTION = {
  id: "etalonnage-solution",
  titre: "Étalonnage d'une solution",
  outils: [
    {
      id: "concentration-solution",
      type: "etalonnageSolution",
      titre: "Concentration d'une solution : Cb et U(Cb)",
      motsCles: "concentration solution étalonnage titrage étalon molécule masse molaire formule Cb U(Cb) incertitude élargie bilan contributions pesées fiole pipette burette équivalence masse volumique eau",
      formules: [
        M.formule(
          M.indice(M.i("C"), M.i("b")), M.o("="),
          M.i("z"), M.o("×"), M.fraction(M.ligne(M.i("m"), M.o("×"), M.i("P"), M.o("/"), M.n(100)), M.i("M")),
          M.o("×"), M.fraction(M.indice(M.i("V"), M.i("a")), M.i("V")),
          M.o("×"), M.fraction(M.n(1), M.indice(M.i("V"), M.t("eq"))),
        ),
        M.formule(M.i("V"), M.o("="), M.fraction(M.indice(M.i("m̄"), M.t("eau")), M.ligne(M.i("ρ"), M.parentheses(M.i("θ"))))),
        M.formule(
          M.fraction(M.u(M.indice(M.i("C"), M.i("b"))), M.indice(M.i("C"), M.i("b"))), M.o("="),
          M.racine(M.somme(), M.exposant(M.parentheses(M.fraction(M.u(M.xi), M.xi)), M.n(2))),
        ),
        M.formule(
          M.xi, M.o("="), M.i("m"), M.o(","), M.i("P"), M.o(","), M.i("V"), M.o(","),
          M.indice(M.i("V"), M.i("a")), M.o(","), M.indice(M.i("V"), M.t("eq")),
        ),
        M.formule(M.ligne(M.i("U"), M.parentheses(M.indice(M.i("C"), M.i("b")))), M.o("="), M.n(2), M.o("×"), M.u(M.indice(M.i("C"), M.i("b")))),
      ],
      aide: "On dissout <var>m</var> d'étalon dans la fiole <var>V</var>, on prélève <var>V<sub>a</sub></var> à la pipette et on titre par la solution à étalonner. <var>z</var> : mol de solution titrante qui réagissent avec 1 mol d'étalon (2 pour l'acide oxalique titré par une base). Chaque verrerie est étalonnée par pesées d'eau : son volume réel est la masse moyenne divisée par <var>ρ</var>(<var>θ</var>), son incertitude l'écart-type de ces volumes. <var>V</var><sub>eq</sub> est corrigé par l'étalonnage de la burette ; son incertitude combine la burette et la dispersion des titrages. <var>u</var>(<var>m</var>) : résolution de la balance, 2 lectures (tare et pesée). <var>u</var>(<var>P</var>) = <var>a</var>/√3.",
      champs: [
        { nom: "masseMolaire", type: "nombre", libelle: "Masse molaire de l'étalon <var>M</var> (g/mol)" },
        { nom: "rapportStoechiometrique", type: "nombre", libelle: "<var>z</var> : mol de solution titrante par mol d'étalon", defaut: "1" },
        { nom: "masse", type: "nombre", libelle: "Masse pesée <var>m</var> (g)" },
        { nom: "resolutionBalance", type: "nombre", libelle: "Résolution de la balance <var>d</var> (g)", defaut: "0,0001" },
        { nom: "purete", type: "nombre", libelle: "Pureté <var>P</var> (%)" },
        { nom: "demiEtenduePurete", type: "nombre", libelle: "Pureté à ± <var>a</var> (%)", defaut: "0,1" },
        { nom: "temperature", type: "nombre", libelle: "Température de l'eau <var>θ</var> (°C)" },
        { nom: "volumeBurette", type: "nombre", libelle: "Volume lu à la burette pendant l'étalonnage (mL)", defaut: "10" },
        { nom: "peseesFiole", type: "liste", libelle: "Pesées d'eau de la fiole (g)", exemple: "49,872 ; 49,861 ; 49,880" },
        { nom: "peseesPipette", type: "liste", libelle: "Pesées d'eau de la pipette (g)", exemple: "9,968 ; 9,975 ; 9,961" },
        { nom: "peseesBurette", type: "liste", libelle: "Pesées d'eau de la burette (g)", exemple: "9,962 ; 9,981 ; 9,955" },
        { nom: "volumesEquivalence", type: "liste", libelle: "Volumes à l'équivalence <var>V</var><sub>eq</sub> (mL)", exemple: "10,12 ; 10,08 ; 10,15" },
      ],
    },
  ],
};
