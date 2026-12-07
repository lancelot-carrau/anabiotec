// Fiche « Préparation de solutions de concentration déterminée » (BTSa ANABIOTEC).

const formaterMasse = (masse) => (masse < 1 ? `${f(masse)} g (${f(masse * 1000)} mg)` : `${f(masse)} g`);

// Seuils du tableau « Validation métrologique et sécurité ».
const MASSE_MINIMALE = 0.01; // g, limite d'une pesée précise sur balance analytique
const CONCENTRATION_PESEE_MAXIMALE = 500; // g/L, soit 50 g pour 100 mL

function verdictMasse(masse, volumeLitres) {
  if (masse < MASSE_MINIMALE) {
    return { niveau: "alerte", texte: "Masse trop faible (moins de 10 mg) : préparez une solution mère plus concentrée ou un volume plus grand, puis diluez." };
  }
  if (masse / volumeLitres > CONCENTRATION_PESEE_MAXIMALE) {
    return { niveau: "alerte", texte: "Masse trop élevée (plus de 50 g pour 100 mL) : revoyez la concentration ou réduisez le volume préparé." };
  }
  return { niveau: "ok", texte: "Masse compatible avec une pesée sur balance analytique." };
}

// Les deux masses molaires vont ensemble : vides toutes les deux si le solide pesé est l'espèce A.
function rapportMassesMolaires(v) {
  const vides = [v.masseMolaireSolide, v.masseMolaireEspece].filter((m) => m === null).length;
  if (vides === 1) throw new Error("Renseignez les deux masses molaires, ou aucune si le solide pesé est l'espèce A elle-même.");
  if (vides === 2) return { solide: 1, espece: 1, auNumerateur: "", auDenominateur: "" };
  return {
    solide: v.masseMolaireSolide,
    espece: v.masseMolaireEspece,
    auNumerateur: ` × ${f(v.masseMolaireSolide)}`,
    auDenominateur: ` × ${f(v.masseMolaireEspece)}`,
  };
}

const masseMassique = (v) => {
  const masses = rapportMassesMolaires(v);
  return Preparation.masseDepuisMassique(v.concentration, v.volume / 1000, masses.solide, masses.espece, v.purete / 100, v.coefficient);
};

const masseMolaire = (v) =>
  Preparation.masseDepuisMolaire(v.concentration, v.volume / 1000, v.masseMolaireSolide, v.purete / 100, v.coefficient);

const PIPETTES_JAUGEES = [1, 2, 5, 10, 20, 25, 50, 100]; // mL

function verdictVerrerie(volumeMere, volumeFille) {
  if (volumeMere < 1) {
    return { niveau: "attention", texte: `Vm = ${f(volumeMere)} mL : trop faible pour une pipette jaugée. Utilisez une pipette à piston adaptée ou faites une dilution intermédiaire.` };
  }
  const pipette = PIPETTES_JAUGEES.find((volume) => Math.abs(volume - volumeMere) < 1e-9 * volume);
  if (pipette) {
    return { niveau: "ok", texte: `Prélevez avec une pipette jaugée de ${pipette} mL, puis complétez dans une fiole jaugée de ${f(volumeFille)} mL.` };
  }
  return { niveau: "attention", texte: `Pas de pipette jaugée de ${f(volumeMere)} mL : utilisez une pipette graduée ou une pipette à piston adaptée.` };
}

const champsCommuns = {
  volume: { nom: "volume", libelle: "Volume final <var>V</var> (mL)" },
  purete: { nom: "purete", libelle: "Pureté <var>P</var> (%)", defaut: "100" },
  coefficient: { nom: "coefficient", libelle: "Coefficient <var>a</var>", defaut: "1" },
};

const P_m = (nom) => M.indice(M.i(nom), M.i("m"));
const P_f = (nom) => M.indice(M.i(nom), M.i("f"));

const PAGE_DISSOLUTION = {
  id: "dissolution",
  titre: "Dissolution d'un solide",
  outils: [
    {
      id: "masse-massique",
      type: "formule",
      titre: "Masse à peser : concentration massique t(A)",
      motsCles: "formule mère masse à peser dissolution concentration massique t g/L solide hydraté pureté",
      formules: [
        M.formule(M.i("m"), M.o("="), M.fraction(
          M.ligne(M.i("t"), M.parentheses(M.i("A")), M.o("×"), M.i("V"), M.o("×"), M.i("M"), M.parentheses(M.t("solide"))),
          M.ligne(M.i("a"), M.o("×"), M.i("P"), M.o("×"), M.i("M"), M.parentheses(M.i("A"))),
        )),
      ],
      aide: "Volume en mL : le site le convertit en litres. Laissez les deux masses molaires vides si le solide pesé est l'espèce A elle-même (solide pur, non hydraté).",
      champs: [
        { nom: "concentration", libelle: "Concentration <var>t</var>(A) (g/L)" },
        champsCommuns.volume,
        { nom: "masseMolaireSolide", libelle: "<var>M</var>(solide) (g/mol)", facultatif: true },
        { nom: "masseMolaireEspece", libelle: "<var>M</var>(A) (g/mol)", facultatif: true },
        champsCommuns.purete,
        champsCommuns.coefficient,
      ],
      resultats: [
        {
          nom: "m",
          calcul: masseMassique,
          detail: (v) => {
            const masses = rapportMassesMolaires(v);
            return `${f(v.concentration)} × ${f(v.volume / 1000)}${masses.auNumerateur} / (${f(v.coefficient)} × ${f(v.purete / 100)}${masses.auDenominateur})`;
          },
          formater: formaterMasse,
        },
        { verdict: (v) => verdictMasse(masseMassique(v), v.volume / 1000) },
      ],
    },
    {
      id: "masse-molaire",
      type: "formule",
      titre: "Masse à peser : concentration molaire C(A)",
      motsCles: "formule mère masse à peser dissolution concentration molaire C mol/L solide hydraté pureté",
      formules: [
        M.formule(M.i("m"), M.o("="), M.fraction(
          M.ligne(M.i("C"), M.parentheses(M.i("A")), M.o("×"), M.i("V"), M.o("×"), M.i("M"), M.parentheses(M.t("solide"))),
          M.ligne(M.i("a"), M.o("×"), M.i("P")),
        )),
      ],
      aide: "<var>M</var>(solide) : masse molaire du réactif réellement pesé, eau d'hydratation ou de solvatation comprise.",
      champs: [
        { nom: "concentration", libelle: "Concentration <var>C</var>(A) (mol/L)" },
        champsCommuns.volume,
        { nom: "masseMolaireSolide", libelle: "<var>M</var>(solide) (g/mol)" },
        champsCommuns.purete,
        champsCommuns.coefficient,
      ],
      resultats: [
        {
          nom: "m",
          calcul: masseMolaire,
          detail: (v) => `${f(v.concentration)} × ${f(v.volume / 1000)} × ${f(v.masseMolaireSolide)} / (${f(v.coefficient)} × ${f(v.purete / 100)})`,
          formater: formaterMasse,
        },
        { verdict: (v) => verdictMasse(masseMolaire(v), v.volume / 1000) },
      ],
    },
  ],
};

const PAGE_DILUTION = {
  id: "dilution",
  titre: "Dilution",
  outils: [
    {
      id: "dilution-volume",
      type: "formule",
      titre: "Volume de solution mère à prélever",
      motsCles: "dilution volume à prélever Vm facteur de dilution F solution mère fille pipette",
      formules: [
        M.formule(P_m("C"), M.o("×"), P_m("V"), M.o("="), P_f("C"), M.o("×"), P_f("V")),
        M.formule(P_m("V"), M.o("="), M.fraction(M.ligne(P_f("C"), M.o("×"), P_f("V")), P_m("C"))),
        M.formule(M.i("F"), M.o("="), M.fraction(P_m("C"), P_f("C")), M.o("="), M.fraction(P_f("V"), P_m("V"))),
      ],
      aide: "Indice m : solution mère ou commerciale (la plus concentrée). Indice f : solution fille, à préparer. Diluer, c'est ajouter du solvant : la quantité de matière de soluté ne change pas (<var>n</var><sub>m</sub> = <var>n</var><sub>f</sub>). La formule vaut en concentration molaire comme massique, avec la même unité pour <var>C</var><sub>m</sub> et <var>C</var><sub>f</sub>. <var>F</var> &gt; 1, sans unité.",
      champs: [
        { nom: "concentrationMere", libelle: "Concentration mère <var>C</var><sub>m</sub>" },
        { nom: "concentrationFille", libelle: "Concentration fille <var>C</var><sub>f</sub>" },
        { nom: "volumeFille", libelle: "Volume à préparer <var>V</var><sub>f</sub> (mL)" },
      ],
      resultats: [
        {
          nom: "Vm",
          unite: " mL",
          calcul: (v) => Preparation.volumeMere(v.concentrationMere, v.concentrationFille, v.volumeFille),
          detail: (v) => `${f(v.concentrationFille)} × ${f(v.volumeFille)} / ${f(v.concentrationMere)}`,
        },
        {
          nom: "F",
          calcul: (v) => Preparation.facteurDilution(v.concentrationMere, v.concentrationFille),
          detail: (v) => `${f(v.concentrationMere)} / ${f(v.concentrationFille)}`,
        },
        {
          verdict: (v) => verdictVerrerie(Preparation.volumeMere(v.concentrationMere, v.concentrationFille, v.volumeFille), v.volumeFille),
        },
      ],
    },
    {
      id: "solution-commerciale",
      type: "formule",
      titre: "Concentration d'une solution commerciale",
      motsCles: "solution commerciale densité masse volumique pourcentage massique acide concentré étiquette",
      formules: [
        M.formule(P_m("t"), M.o("="), M.n(10), M.o("×"), M.i("P"), M.parentheses(M.t("%")), M.o("×"), M.i("d")),
        M.formule(P_m("C"), M.o("="), M.fraction(M.ligne(M.n(10), M.o("×"), M.i("P"), M.parentheses(M.t("%")), M.o("×"), M.i("d")), M.i("M"))),
      ],
      aide: "L'étiquette donne la densité <var>d</var> et le pourcentage massique <var>P</var>. Origine : <var>t</var><sub>m</sub> = <var>ρ</var> × <var>P</var>(%) / 100 avec <var>ρ</var> = 1000 × <var>d</var> en g·L⁻¹.",
      champs: [
        { nom: "pourcentage", libelle: "Pourcentage massique <var>P</var> (%)" },
        { nom: "densite", libelle: "Densité <var>d</var>" },
        { nom: "masseMolaire", libelle: "Masse molaire <var>M</var> (g/mol)", facultatif: true },
      ],
      resultats: [
        {
          nom: "tm",
          unite: " g/L",
          calcul: (v) => Preparation.concentrationMassiqueCommerciale(v.pourcentage, v.densite),
          detail: (v) => `10 × ${f(v.pourcentage)} × ${f(v.densite)}`,
        },
        {
          nom: "Cm",
          unite: " mol/L",
          calcul: (v) => (v.masseMolaire === null ? null : Preparation.concentrationMolaireCommerciale(v.pourcentage, v.densite, v.masseMolaire)),
          detail: (v) => `${f(Preparation.concentrationMassiqueCommerciale(v.pourcentage, v.densite))} / ${f(v.masseMolaire)}`,
        },
      ],
    },
  ],
};
