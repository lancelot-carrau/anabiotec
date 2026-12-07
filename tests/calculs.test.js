// Lancer avec : node --test tests/
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const contexte = vm.createContext({});
for (const fichier of ["nombre.js", "texte.js", "tables-critiques.js", "calculs.js", "chimie.js", "etalonnage-solution.js"]) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "js", fichier), "utf8"), contexte);
}
const { Nombre, Serie, Etalonnage, Indicateurs, Incertitudes, TestsAberrants, Verdict, Preparation, Chromatographie, Eau, EtalonnageSolution, Formule, Molecules } = vm.runInContext(
  "({ Nombre, Serie, Etalonnage, Indicateurs, Incertitudes, TestsAberrants, Verdict, Preparation, Chromatographie, Eau, EtalonnageSolution, Formule, Molecules })",
  contexte,
);

const proche = (obtenu, attendu, tolerance = 1e-9) =>
  assert.ok(Math.abs(obtenu - attendu) < tolerance, `${obtenu} ≠ ${attendu}`);

const MESURES = [10.12, 10.08, 10.15, 10.11, 10.09];

test("moyenne, écart-type expérimental et CV d'une série", () => {
  const serie = new Serie(MESURES);
  proche(serie.moyenne, 10.11);
  proche(serie.ecartType, 0.02738612787525837);
  proche(serie.coefficientVariation, 0.27088158135764956);
});

test("incertitude de type A = s / √n", () => {
  proche(new Serie(MESURES).incertitudeTypeA, 0.02738612787525837 / Math.sqrt(5));
});

test("erreur aléatoire de chaque mesure = yi − ȳ", () => {
  const ecarts = new Serie(MESURES).ecartsAleatoires.map((e) => e.ecart);
  proche(ecarts[0], 0.01, 1e-12);
  proche(ecarts.reduce((a, b) => a + b, 0), 0, 1e-12);
});

test("une série d'une seule mesure est refusée", () => {
  assert.throws(() => new Serie([1]), /au moins 2/);
});

test("erreur de mesure, biais, biais relatif, recouvrement", () => {
  proche(Indicateurs.erreurMesure(10.12, 10), 0.12, 1e-12);
  proche(Indicateurs.biais(10.11, 10), 0.11, 1e-12);
  proche(Indicateurs.biaisRelatif(10.11, 10), 1.1, 1e-12);
  assert.equal(Indicateurs.tauxRecouvrement(9.6, 10), 96);
  assert.throws(() => Indicateurs.tauxRecouvrement(1, 0), /différent de 0/);
});

test("droite d'étalonnage, LD et LQ", () => {
  const points = [[0, 0.002], [2, 0.105], [4, 0.201], [6, 0.309], [8, 0.398]].map(([x, y]) => ({ x, y }));
  const droite = new Etalonnage(points);
  proche(droite.pente, 0.0498, 1e-12);
  proche(Indicateurs.limiteDetection(droite.ecartTypeResiduel, droite.pente), 0.316411325902281, 1e-9);
  proche(Indicateurs.limiteQuantification(droite.ecartTypeResiduel, droite.pente), 0.9588221997038818, 1e-9);
});

test("sensibilité = Δsignal / Δgrandeur", () => {
  proche(Indicateurs.sensibilite(0.105, 0.309, 2, 6), 0.051, 1e-12);
});

test("incertitudes de type B", () => {
  assert.equal(Incertitudes.certificat(0.02, 2), 0.01);
  proche(Incertitudes.toleranceVerrerie(0.03), 0.03 / Math.sqrt(6));
  proche(Incertitudes.limitesRectangulaires(0.05), 0.05 / Math.sqrt(3));
  proche(Incertitudes.resolution(0.1), 0.1 / Math.sqrt(12));
});

test("incertitude liée à la température, quel que soit l'ordre des températures", () => {
  const attendu = (2.1e-4 * 100 * 5) / Math.sqrt(3);
  proche(Incertitudes.temperature(2.1e-4, 100, 25, 20), attendu);
  proche(Incertitudes.temperature(2.1e-4, 100, 20, 25), attendu);
});

test("incertitude composée, modèle additif", () => {
  proche(Incertitudes.composeeAdditive([{ incertitude: 0.03 }, { incertitude: 0.04 }]), 0.05);
});

test("chaque lecture compte une fois dans la variance composée", () => {
  proche(Incertitudes.pourLectures(0.1, 2), Math.sqrt(2) * 0.1);
  assert.throws(() => Incertitudes.pourLectures(0.1, 1.5), /nombre de lectures/);
  proche(Incertitudes.composeeAdditive([{ incertitude: 0.03, lectures: 2 }, { incertitude: 0.04 }]), Math.sqrt(2 * 0.03 ** 2 + 0.04 ** 2));
  const relative = Incertitudes.composeeRelative([{ valeur: 10, incertitude: 0.3, lectures: 2 }]);
  proche(relative, Math.sqrt(2) * 0.03);
});

test("incertitude composée, modèle multiplicatif (variance relative)", () => {
  const relative = Incertitudes.composeeRelative([
    { valeur: 10, incertitude: 0.3 },
    { valeur: 20, incertitude: 0.8 },
  ]);
  proche(relative, 0.05);
});

test("incertitude élargie U = k × uc", () => {
  proche(Incertitudes.elargie(0.05, 2), 0.1);
});

test("Grubbs : une valeur très éloignée est aberrante", () => {
  const resultat = new TestsAberrants([10.1, 10.2, 10.15, 10.12, 10.18, 12.5]).grubbs();
  assert.equal(resultat.suspecte, 12.5);
  assert.equal(resultat.verdict, Verdict.ABERRANTE);
});

test("Grubbs : une série homogène est conservée", () => {
  assert.equal(new TestsAberrants(MESURES).grubbs().verdict, Verdict.CONSERVEE);
});

test("Dixon : rapport r10 pour n ≤ 7", () => {
  const resultat = new TestsAberrants([10.1, 10.2, 10.15, 10.12, 10.18, 12.5]).dixon();
  assert.equal(resultat.rapport, "r10");
  proche(resultat.statistique, (12.5 - 10.2) / (12.5 - 10.1));
  assert.equal(resultat.verdict, Verdict.ABERRANTE);
});

test("Dixon : la valeur basse est testée quand c'est elle la plus éloignée", () => {
  const resultat = new TestsAberrants([5.0, 10.1, 10.2, 10.15, 10.12, 10.18, 10.11, 10.14]).dixon();
  assert.equal(resultat.suspecte, 5.0);
  assert.equal(resultat.rapport, "r11");
});

test("les tests refusent n hors des tables", () => {
  assert.throws(() => new TestsAberrants(Array.from({ length: 26 }, (_, i) => i)).dixon(), /n = 3 à n = 25/);
});

// Exemples résolus de la fiche « Préparation de solutions de concentration déterminée ».
test("cas 1 : caféine pure, m = t × V", () => {
  proche(Preparation.masseDepuisMassique(0.5, 0.2, 194.19, 194.19, 1, 1), 0.1, 1e-12);
});

test("cas 2 : lactose monohydraté, M(solide) ≠ M(A)", () => {
  proche(Preparation.masseDepuisMassique(10, 0.2, 360.32, 342.3, 1, 1), 2.1053, 1e-4);
});

test("cas 3 : soude à 98 %, concentration molaire", () => {
  proche(Preparation.masseDepuisMolaire(5e-2, 0.2, 40, 0.98, 1), 0.40816, 1e-5);
});

test("cas 4 : glycyrrhizinate monoammoniacal à 90 %", () => {
  proche(Preparation.masseDepuisMassique(0.5, 0.1, 840, 822.9, 0.9, 1), 0.05671, 1e-5);
});

test("coefficient a = 2 pour NH4+ dans (NH4)2SO4", () => {
  proche(Preparation.masseDepuisMolaire(0.1, 1, 132.14, 1, 2), 6.607, 1e-9);
});

test("dilution de la caféine : Vm = 10 mL et F = 5", () => {
  assert.equal(Preparation.volumeMere(500, 100, 50), 10);
  assert.equal(Preparation.facteurDilution(500, 100), 5);
});

test("une solution fille plus concentrée que la mère est refusée", () => {
  assert.throws(() => Preparation.volumeMere(100, 500, 50), /moins concentrée/);
});

test("acide nitrique commercial à 65 %, d = 1,42", () => {
  proche(Preparation.concentrationMassiqueCommerciale(65, 1.42), 923, 1e-9);
  proche(Preparation.concentrationMolaireCommerciale(65, 1.42, 63.01), 14.649, 1e-3);
});

test("rapport frontal Rf = d / D", () => {
  assert.equal(Chromatographie.rapportFrontal(3, 6), 0.5);
  assert.throws(() => Chromatographie.rapportFrontal(7, 6), /front du solvant/);
});

test("nombre de plateaux, hauteur de plateau et hauteur réduite", () => {
  const plateaux = Chromatographie.nombrePlateaux(5, 0.2);
  proche(plateaux, 3462.5);
  proche(Chromatographie.hauteurPlateau(150000, 10000), 15); // L = 15 cm en µm
  assert.equal(Chromatographie.hauteurReduite(15, 5), 3);
});

test("résolution R = 1,18 × ΔtR / (w1 + w2)", () => {
  proche(Chromatographie.resolution(4, 5, 0.3, 0.3), 1.18 / 0.6);
});

test("équation de résolution : quadrupler N double R", () => {
  const r1 = Chromatographie.resolutionPurnell(10000, 1.1, 4);
  proche(r1, 25 * (0.1 / 1.1) * 0.8);
  proche(Chromatographie.resolutionPurnell(40000, 1.1, 4), 2 * r1);
});

test("facteur de rétention et sélectivité", () => {
  assert.equal(Chromatographie.facteurRetention(5, 1), 4);
  assert.equal(Chromatographie.selectivite(4, 5), 1.25);
});

test("coefficient de partage K = Cs / Cm, nul au temps mort", () => {
  assert.equal(Chromatographie.coefficientPartage(0, 2), 0);
  assert.equal(Chromatographie.coefficientPartage(6, 2), 3);
});

test("étalonnage externe à un seul étalon", () => {
  assert.equal(Chromatographie.concentrationUnEtalon(150, 100, 20), 30);
});

test("concentration lue sur la droite d'étalonnage", () => {
  const droite = new Etalonnage([{ x: 0, y: 1 }, { x: 1, y: 3 }, { x: 2, y: 5 }]);
  proche(droite.grandeurPour(4), 1.5);
});

test("chaque page et chaque outil du catalogue a un identifiant unique", () => {
  const catalogue = vm.createContext({});
  const fichiers = ["nombre", "tables-critiques", "calculs", "mathml", "catalogue/erreurs", "catalogue/qualite",
    "catalogue/incertitude", "catalogue/preparation", "catalogue/chromatographie"];
  for (const fichier of fichiers) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "js", `${fichier}.js`), "utf8"), catalogue);
  }
  const identifiants = vm.runInContext(
    "[PAGE_ERREURS, PAGE_QUALITE, PAGE_INCERTITUDE, PAGE_DISSOLUTION, PAGE_DILUTION, PAGE_CHROMATOGRAMME, PAGE_QUANTITATIF]"
      + ".flatMap((page) => [page.id, ...page.outils.map((outil) => outil.id)])",
    catalogue,
  );
  assert.deepEqual([...identifiants.filter((id, i) => identifiants.indexOf(id) !== i)], []);
});

const ETALONNAGE_SOLUTION = {
  masseMolaire: 204.22,
  rapportStoechiometrique: 1,
  masse: 1.0236,
  purete: 99.9,
  resolutionBalance: 0.0001,
  demiEtenduePurete: 0.1,
  temperature: 22,
  peseesFiole: [49.872, 49.861, 49.88],
  peseesPipette: [9.968, 9.975, 9.961],
  peseesBurette: [9.962, 9.981, 9.955],
  volumeBurette: 10,
  volumesEquivalence: [10.12, 10.08, 10.15],
};

test("masse volumique de l'eau à 22 °C", () => {
  proche(Eau.masseVolumique(22), 0.99777, 5e-6);
  assert.throws(() => Eau.masseVolumique(60), /entre 0 et 40/);
});

test("concentration d'une solution étalonnée par l'hydrogénophtalate (valeurs du document)", () => {
  const etalonnage = new EtalonnageSolution(ETALONNAGE_SOLUTION);
  const quantite = (1.0236 * 0.999) / 204.22;
  const attendu = (quantite * etalonnage.pipette.volume) / etalonnage.fiole.volume / (etalonnage.volumeEquivalence / 1000);
  proche(etalonnage.concentration, attendu);
  proche(etalonnage.concentration, 0.09904, 5e-5);
  proche(etalonnage.volumeEquivalence, (30.35 / 3) * (29.898 / 3 / Eau.masseVolumique(22) / 10), 1e-9);
});

test("les contributions à la variance font 100 %", () => {
  const { contributions } = new EtalonnageSolution(ETALONNAGE_SOLUTION);
  proche(contributions.reduce((somme, c) => somme + c.part, 0), 100);
  assert.ok(contributions[0].part >= contributions.at(-1).part);
});

test("un résultat s'écrit avec U à deux chiffres significatifs", () => {
  const { valeur, incertitude } = Nombre.formaterAvecIncertitude(0.0990412, 0.000654);
  assert.equal(valeur, "0,09904");
  assert.equal(incertitude, "0,00065");
});

test("masse molaire calculée depuis la formule brute, hydrates et parenthèses compris", () => {
  proche(Formule.masseMolaire("C8H5KO4"), 204.222, 1e-9);
  proche(Formule.masseMolaire("CuSO4·5H2O"), 249.677, 1e-9);
  proche(Formule.masseMolaire("CuSO4.5H2O"), 249.677, 1e-9);
  proche(Formule.masseMolaire("Ca(OH)2"), 74.092, 1e-9);
  proche(Formule.masseMolaire("Fe(NH4)2(SO4)2·6H2O"), 392.125, 1e-9);
  assert.throws(() => Formule.masseMolaire("Xy2"), /élément connu/);
  assert.equal(Formule.essayer("acide"), null);
  assert.equal(Formule.ecrire("CuSO4.5H2O"), "CuSO₄·5H₂O");
});

test("recherche de molécules par nom, synonyme ou formule", () => {
  assert.equal(Molecules.chercher("hpk")[0].formule, "C8H5KO4");
  assert.equal(Molecules.chercher("acide oxal")[0].nom, "Acide oxalique dihydraté");
  assert.equal(Molecules.chercher("C8H5KO4")[0].nom, "Hydrogénophtalate de potassium");
  const libre = Molecules.chercher("C10H8");
  assert.equal(libre.at(-1).nom, "Formule saisie");
  proche(libre.at(-1).masseMolaire, 128.174, 1e-9);
  assert.deepEqual([...Molecules.chercher("zzz")], []);
});
