// Masses molaires calculées depuis la formule brute : une seule source, le tableau périodique.

// Masses atomiques standard abrégées (IUPAC 2021), en g/mol.
const MASSES_ATOMIQUES = {
  H: 1.008, He: 4.0026, Li: 6.94, Be: 9.0122, B: 10.81, C: 12.011, N: 14.007, O: 15.999, F: 18.998, Ne: 20.18,
  Na: 22.99, Mg: 24.305, Al: 26.982, Si: 28.085, P: 30.974, S: 32.06, Cl: 35.45, Ar: 39.95, K: 39.098, Ca: 40.078,
  Sc: 44.956, Ti: 47.867, V: 50.942, Cr: 51.996, Mn: 54.938, Fe: 55.845, Co: 58.933, Ni: 58.693, Cu: 63.546, Zn: 65.38,
  Ga: 69.723, Ge: 72.63, As: 74.922, Se: 78.971, Br: 79.904, Kr: 83.798, Rb: 85.468, Sr: 87.62, Y: 88.906, Zr: 91.224,
  Nb: 92.906, Mo: 95.95, Ru: 101.07, Rh: 102.91, Pd: 106.42, Ag: 107.87, Cd: 112.41, In: 114.82, Sn: 118.71, Sb: 121.76,
  Te: 127.6, I: 126.9, Xe: 131.29, Cs: 132.91, Ba: 137.33, La: 138.91, Ce: 140.12, Nd: 144.24, Gd: 157.25, W: 183.84,
  Pt: 195.08, Au: 196.97, Hg: 200.59, Tl: 204.38, Pb: 207.2, Bi: 208.98, Th: 232.04, U: 238.03,
};

// Lit une formule brute : C8H5KO4, Ca(OH)2, CuSO4·5H2O (le point peut aussi s'écrire « . » ou « * »).
class Formule {
  constructor(texte) {
    this.texte = texte.trim().replace(/\s+/g, "");
    if (this.texte === "") throw new Error("La formule est vide.");
    this.position = 0;
    this.atomes = this.#lireFormule();
  }

  static masseMolaire(texte) {
    return new Formule(texte).masseMolaire;
  }

  // null si le texte n'est pas une formule valide (pratique pour une recherche libre).
  static essayer(texte) {
    try {
      return new Formule(texte);
    } catch {
      return null;
    }
  }

  // Chiffres en indice, sauf le coefficient d'un hydrate : CuSO₄·5H₂O.
  static ecrire(texte) {
    const indices = "₀₁₂₃₄₅₆₇₈₉";
    return texte
      .trim()
      .replace(/[.*]/g, "·")
      .replace(/([A-Za-z)\]])(\d+)/g, (_, avant, nombre) => avant + [...nombre].map((c) => indices[c]).join(""));
  }

  get masseMolaire() {
    return Object.entries(this.atomes).reduce((somme, [symbole, nombre]) => somme + MASSES_ATOMIQUES[symbole] * nombre, 0);
  }

  #lireFormule() {
    const total = {};
    do {
      const coefficient = this.#lireNombre() ?? 1;
      Formule.#ajouter(total, this.#lireGroupe(), coefficient);
    } while (this.#lireSeparateur());
    if (this.position < this.texte.length) this.#erreur();
    return total;
  }

  #lireGroupe(fermeture = null) {
    const atomes = {};
    while (this.position < this.texte.length) {
      const caractere = this.texte[this.position];
      if (caractere === fermeture) break;
      if (caractere === "(" || caractere === "[") {
        this.position++;
        const interieur = this.#lireGroupe(caractere === "(" ? ")" : "]");
        if (this.texte[this.position] !== (caractere === "(" ? ")" : "]")) this.#erreur();
        this.position++;
        Formule.#ajouter(atomes, interieur, this.#lireNombre() ?? 1);
      } else if (/[A-Z]/.test(caractere)) {
        const symbole = this.texte.slice(this.position).match(/^[A-Z][a-z]?/)[0];
        if (!(symbole in MASSES_ATOMIQUES)) throw new Error(`« ${symbole} » n'est pas un élément connu.`);
        this.position += symbole.length;
        Formule.#ajouter(atomes, { [symbole]: 1 }, this.#lireNombre() ?? 1);
      } else {
        break;
      }
    }
    if (Object.keys(atomes).length === 0) this.#erreur();
    return atomes;
  }

  #lireNombre() {
    const nombre = this.texte.slice(this.position).match(/^\d+/);
    if (!nombre) return null;
    this.position += nombre[0].length;
    return Number(nombre[0]);
  }

  #lireSeparateur() {
    if (!"·.*•".includes(this.texte[this.position] ?? "x")) return false;
    this.position++;
    return true;
  }

  #erreur() {
    throw new Error(`Formule illisible : « ${this.texte} ». Exemple attendu : CuSO4·5H2O.`);
  }

  static #ajouter(total, atomes, coefficient) {
    for (const [symbole, nombre] of Object.entries(atomes)) total[symbole] = (total[symbole] ?? 0) + nombre * coefficient;
  }
}

// z : mol de solution titrante par mol d'étalon, pour le titrage indiqué.
const MOLECULES = [
  { nom: "Hydrogénophtalate de potassium", autres: "HPK KHP phtalate acide", formule: "C8H5KO4", z: 1, titrant: "NaOH" },
  { nom: "Acide oxalique dihydraté", formule: "C2H2O4·2H2O", z: 2, titrant: "NaOH" },
  { nom: "Acide sulfamique", formule: "H3NSO3", z: 1, titrant: "NaOH" },
  { nom: "Acide benzoïque", formule: "C7H6O2", z: 1, titrant: "NaOH" },
  { nom: "Carbonate de sodium", formule: "Na2CO3", z: 2, titrant: "HCl" },
  { nom: "Tétraborate de sodium décahydraté", autres: "borax", formule: "Na2B4O7·10H2O", z: 2, titrant: "HCl" },
  { nom: "Tris(hydroxyméthyl)aminométhane", autres: "TRIS THAM trométamol", formule: "C4H11NO3", z: 1, titrant: "HCl" },
  { nom: "Oxalate de sodium", formule: "Na2C2O4", z: 0.4, titrant: "KMnO4" },
  { nom: "Dichromate de potassium", formule: "K2Cr2O7", z: 6, titrant: "Na2S2O3" },
  { nom: "Iodate de potassium", formule: "KIO3", z: 6, titrant: "Na2S2O3" },
  { nom: "Chlorure de sodium", autres: "sel", formule: "NaCl", z: 1, titrant: "AgNO3" },
  { nom: "Carbonate de calcium", formule: "CaCO3", z: 1, titrant: "EDTA" },
  { nom: "Zinc", formule: "Zn", z: 1, titrant: "EDTA" },
  { nom: "Sulfate de fer(II) et d'ammonium hexahydraté", autres: "sel de Mohr", formule: "Fe(NH4)2(SO4)2·6H2O", z: 0.2, titrant: "KMnO4" },

  { nom: "Acide chlorhydrique", autres: "chlorure d'hydrogène", formule: "HCl" },
  { nom: "Acide nitrique", formule: "HNO3" },
  { nom: "Acide sulfurique", formule: "H2SO4" },
  { nom: "Acide phosphorique", autres: "orthophosphorique", formule: "H3PO4" },
  { nom: "Acide acétique", autres: "éthanoïque vinaigre", formule: "C2H4O2" },
  { nom: "Acide formique", autres: "méthanoïque", formule: "CH2O2" },
  { nom: "Acide citrique", formule: "C6H8O7" },
  { nom: "Acide citrique monohydraté", formule: "C6H8O7·H2O" },
  { nom: "Acide lactique", formule: "C3H6O3" },
  { nom: "Acide ascorbique", autres: "vitamine C", formule: "C6H8O6" },
  { nom: "Acide tartrique", formule: "C4H6O6" },
  { nom: "Acide malique", formule: "C4H6O5" },
  { nom: "Acide salicylique", formule: "C7H6O3" },
  { nom: "Acide acétylsalicylique", autres: "aspirine", formule: "C9H8O4" },
  { nom: "Acide borique", formule: "H3BO3" },
  { nom: "Acide oxalique anhydre", formule: "C2H2O4" },
  { nom: "Acide éthylènediaminetétraacétique", autres: "EDTA acide", formule: "C10H16N2O8" },
  { nom: "EDTA disodique dihydraté", autres: "éthylènediaminetétraacétate Na2EDTA", formule: "C10H14N2Na2O8·2H2O" },

  { nom: "Hydroxyde de sodium", autres: "soude", formule: "NaOH" },
  { nom: "Hydroxyde de potassium", autres: "potasse", formule: "KOH" },
  { nom: "Hydroxyde de calcium", autres: "chaux éteinte", formule: "Ca(OH)2" },
  { nom: "Ammoniac", formule: "NH3" },
  { nom: "Hydrogénocarbonate de sodium", autres: "bicarbonate", formule: "NaHCO3" },

  { nom: "Chlorure de potassium", formule: "KCl" },
  { nom: "Chlorure de calcium", formule: "CaCl2" },
  { nom: "Chlorure de calcium dihydraté", formule: "CaCl2·2H2O" },
  { nom: "Chlorure de magnésium hexahydraté", formule: "MgCl2·6H2O" },
  { nom: "Chlorure d'ammonium", formule: "NH4Cl" },
  { nom: "Chlorure de baryum dihydraté", formule: "BaCl2·2H2O" },
  { nom: "Chlorure de fer(III)", formule: "FeCl3" },
  { nom: "Chlorure de fer(III) hexahydraté", formule: "FeCl3·6H2O" },
  { nom: "Chlorure de cobalt(II) hexahydraté", formule: "CoCl2·6H2O" },
  { nom: "Chlorure de lithium", formule: "LiCl" },
  { nom: "Bromure de potassium", formule: "KBr" },
  { nom: "Iodure de potassium", formule: "KI" },
  { nom: "Fluorure de sodium", formule: "NaF" },
  { nom: "Diiode", autres: "iode", formule: "I2" },
  { nom: "Nitrate d'argent", formule: "AgNO3" },
  { nom: "Nitrate de potassium", formule: "KNO3" },
  { nom: "Nitrate de sodium", formule: "NaNO3" },
  { nom: "Nitrite de sodium", formule: "NaNO2" },
  { nom: "Nitrate de plomb(II)", formule: "Pb(NO3)2" },
  { nom: "Nitrate de calcium tétrahydraté", formule: "Ca(NO3)2·4H2O" },
  { nom: "Sulfate de cuivre(II) anhydre", formule: "CuSO4" },
  { nom: "Sulfate de cuivre(II) pentahydraté", formule: "CuSO4·5H2O" },
  { nom: "Sulfate de fer(II) heptahydraté", formule: "FeSO4·7H2O" },
  { nom: "Sulfate de magnésium heptahydraté", formule: "MgSO4·7H2O" },
  { nom: "Sulfate de zinc heptahydraté", formule: "ZnSO4·7H2O" },
  { nom: "Sulfate de nickel(II) hexahydraté", formule: "NiSO4·6H2O" },
  { nom: "Sulfate de manganèse(II) monohydraté", formule: "MnSO4·H2O" },
  { nom: "Sulfate de sodium", formule: "Na2SO4" },
  { nom: "Sulfate d'ammonium", formule: "(NH4)2SO4" },
  { nom: "Sulfate d'aluminium octadécahydraté", formule: "Al2(SO4)3·18H2O" },
  { nom: "Sulfite de sodium", formule: "Na2SO3" },
  { nom: "Thiosulfate de sodium", formule: "Na2S2O3" },
  { nom: "Thiosulfate de sodium pentahydraté", formule: "Na2S2O3·5H2O" },
  { nom: "Permanganate de potassium", formule: "KMnO4" },
  { nom: "Chromate de potassium", formule: "K2CrO4" },
  { nom: "Dihydrogénophosphate de potassium", formule: "KH2PO4" },
  { nom: "Hydrogénophosphate de dipotassium", formule: "K2HPO4" },
  { nom: "Dihydrogénophosphate de sodium dihydraté", formule: "NaH2PO4·2H2O" },
  { nom: "Hydrogénophosphate de disodium dodécahydraté", formule: "Na2HPO4·12H2O" },
  { nom: "Acétate de sodium", autres: "éthanoate", formule: "C2H3NaO2" },
  { nom: "Acétate de sodium trihydraté", autres: "éthanoate", formule: "C2H3NaO2·3H2O" },
  { nom: "Citrate trisodique dihydraté", formule: "C6H5Na3O7·2H2O" },
  { nom: "Peroxyde d'hydrogène", autres: "eau oxygénée", formule: "H2O2" },
  { nom: "Eau", formule: "H2O" },
  { nom: "Dioxyde de carbone", formule: "CO2" },

  { nom: "Glucose", autres: "dextrose", formule: "C6H12O6" },
  { nom: "Glucose monohydraté", formule: "C6H12O6·H2O" },
  { nom: "Fructose", formule: "C6H12O6" },
  { nom: "Saccharose", autres: "sucre", formule: "C12H22O11" },
  { nom: "Lactose monohydraté", formule: "C12H22O11·H2O" },
  { nom: "Sorbitol", formule: "C6H14O6" },
  { nom: "Glycérol", autres: "glycérine", formule: "C3H8O3" },
  { nom: "Urée", formule: "CH4N2O" },
  { nom: "Glycine", formule: "C2H5NO2" },
  { nom: "Alanine", formule: "C3H7NO2" },
  { nom: "Caféine", formule: "C8H10N4O2" },
  { nom: "Paracétamol", autres: "acétaminophène", formule: "C8H9NO2" },
  { nom: "Ibuprofène", formule: "C13H18O2" },
  { nom: "Vanilline", formule: "C8H8O3" },
  { nom: "Cholestérol", formule: "C27H46O" },
  { nom: "Quinine", formule: "C20H24N2O2" },
  { nom: "Riboflavine", autres: "vitamine B2", formule: "C17H20N4O6" },
  { nom: "Saccharine", formule: "C7H5NO3S" },
  { nom: "Nicotine", formule: "C10H14N2" },
  { nom: "Phénol", formule: "C6H6O" },
  { nom: "Éthanol", formule: "C2H6O" },
  { nom: "Méthanol", formule: "CH4O" },
  { nom: "Propan-2-ol", autres: "isopropanol", formule: "C3H8O" },
  { nom: "Acétone", autres: "propanone", formule: "C3H6O" },
  { nom: "Acétonitrile", formule: "C2H3N" },
  { nom: "Acétate d'éthyle", autres: "éthanoate", formule: "C4H8O2" },
  { nom: "Hexane", formule: "C6H14" },
  { nom: "Cyclohexane", formule: "C6H12" },
  { nom: "Toluène", formule: "C7H8" },
  { nom: "Benzène", formule: "C6H6" },
  { nom: "Dichlorométhane", formule: "CH2Cl2" },
  { nom: "Chloroforme", autres: "trichlorométhane", formule: "CHCl3" },
  { nom: "Phénolphtaléine", formule: "C20H14O4" },
  { nom: "Hélianthine", autres: "méthylorange", formule: "C14H14N3NaO3S" },
  { nom: "Bleu de bromothymol", formule: "C27H28Br2O5S" },
  { nom: "Noir ériochrome T", autres: "NET", formule: "C20H12N3NaO7S" },
];

// Recherche par nom, synonyme ou formule ; une formule inconnue de la liste est quand même calculée.
const Molecules = {
  MAX_RESULTATS: 8,

  index: MOLECULES.map((molecule) => ({
    ...molecule,
    masseMolaire: Formule.masseMolaire(molecule.formule),
    motsNom: mots(molecule.nom),
    motsTexte: [...mots(`${molecule.nom} ${molecule.autres ?? ""}`), ...mots(molecule.formule)],
  })),

  chercher(texte) {
    const termes = mots(texte);
    if (termes.length === 0) return [];
    const trouvees = this.index
      .filter((molecule) => termes.every((terme) => commenceUnMot(molecule.motsTexte, terme)))
      .sort((a, b) => this.pertinence(b, termes) - this.pertinence(a, termes));
    const formule = Formule.essayer(texte);
    const ecrite = formule && Formule.ecrire(formule.texte);
    if (!formule || trouvees.some((m) => Formule.ecrire(m.formule) === ecrite)) return trouvees.slice(0, this.MAX_RESULTATS);
    // Formule absente de la liste : proposée en dernier, pour ne pas masquer les molécules connues pendant la frappe.
    return [...trouvees.slice(0, this.MAX_RESULTATS - 1), { nom: "Formule saisie", formule: formule.texte, masseMolaire: formule.masseMolaire }];
  },

  // Le nom d'abord, puis les étalons (z connu) avant les autres molécules.
  pertinence(molecule, termes) {
    return termes.filter((terme) => commenceUnMot(molecule.motsNom, terme)).length * 2 + (molecule.z ? 1 : 0);
  },
};
