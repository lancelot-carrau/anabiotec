// Recherche tolérante : sans accents ni majuscules, par début de mot.
const normaliser = (texte) =>
  texte.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

// Mots d'un texte normalisé : « écart-type » donne « ecart » et « type ».
const mots = (texte) => normaliser(texte).split(/[^\p{L}\p{N}]+/u).filter(Boolean);

// Un terme correspond s'il commence un des mots : « b » trouve « biais », pas « ordonnée ».
const commenceUnMot = (listeMots, terme) => listeMots.some((mot) => mot.startsWith(terme));
