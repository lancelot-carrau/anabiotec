// Concentration d'une solution, étalonnée par titrage d'un étalon pesé, avec bilan d'incertitude.

// acidites : nombre d'ions H+ cédés par molécule, donc mol de réactif titrant par mol d'étalon.
const ETALONS = {
  hpk: { nom: "Hydrogénophtalate de potassium (HPK)", masseMolaire: 204.22, acidites: 1 },
  oxalique: { nom: "Acide oxalique dihydraté", masseMolaire: 126.07, acidites: 2 },
  sulfamique: { nom: "Acide sulfamique", masseMolaire: 97.09, acidites: 1 },
};

const Eau = {
  // Masse volumique de l'eau en g/mL, formule de Tanaka et al. (Metrologia, 2001), valable de 0 à 40 °C.
  masseVolumique(temperature) {
    if (temperature < 0 || temperature > 40) {
      throw new Error("La température doit être comprise entre 0 et 40 °C pour calculer la masse volumique de l'eau.");
    }
    const t = temperature;
    return 0.99997495 * (1 - ((t - 3.983035) ** 2 * (t + 301.797)) / (522528.9 * (t + 69.34881)));
  },
};

// Verrerie étalonnée par pesées d'eau : volume réel = masse moyenne / ρ.
// La verrerie n'est utilisée qu'une fois dans le dosage : son incertitude est l'écart-type de répétabilité.
class VerrerieEtalonnee {
  constructor(nom, pesees, masseVolumique) {
    if (pesees.length < 2) throw new Error(`${nom} : il faut au moins 2 pesées pour estimer la répétabilité.`);
    this.serie = new Serie(pesees.map((masse) => masse / masseVolumique));
  }

  get volume() {
    return this.serie.moyenne;
  }

  get incertitude() {
    return this.serie.ecartType;
  }
}

class EtalonnageSolution {
  constructor({ etalon, masse, purete, resolutionBalance, demiEtenduePurete, temperature, peseesFiole, peseesPipette, peseesBurette, volumeBurette, volumesEquivalence }) {
    this.etalon = ETALONS[etalon];
    if (!this.etalon) throw new Error(`Étalon inconnu : ${etalon}.`);
    if (purete <= 0 || purete > 100) throw new Error("La pureté P doit être comprise entre 0 et 100 %.");
    exigerNonNul(masse, "La masse pesée m");
    exigerNonNul(volumeBurette, "Le volume délivré par la burette lors de l'étalonnage");
    if (volumesEquivalence.length === 0) throw new Error("Saisissez au moins un volume à l'équivalence.");

    this.masse = masse;
    this.purete = purete;
    this.resolutionBalance = resolutionBalance;
    this.demiEtenduePurete = demiEtenduePurete;
    this.masseVolumique = Eau.masseVolumique(temperature);
    this.fiole = new VerrerieEtalonnee("Fiole", peseesFiole, this.masseVolumique);
    this.pipette = new VerrerieEtalonnee("Pipette", peseesPipette, this.masseVolumique);
    this.burette = new VerrerieEtalonnee("Burette", peseesBurette, this.masseVolumique);
    this.volumeBurette = volumeBurette;
    this.equivalence = volumesEquivalence;
  }

  // La burette délivre réellement Vmesuré pour Vlu affiché : on corrige Veq du même facteur.
  get facteurBurette() {
    return this.burette.volume / this.volumeBurette;
  }

  get moyenneEquivalence() {
    return this.equivalence.reduce((somme, v) => somme + v, 0) / this.equivalence.length;
  }

  get volumeEquivalence() {
    return this.moyenneEquivalence * this.facteurBurette;
  }

  // Cb = z × (m × P/100 / M) × (Va / V) / Veq, volumes en mL
  get concentration() {
    const quantiteEtalon = (this.masse * this.purete) / 100 / this.etalon.masseMolaire;
    const quantitePrelevee = (quantiteEtalon * this.pipette.volume) / this.fiole.volume;
    exigerNonNul(this.volumeEquivalence, "Le volume à l'équivalence");
    return (this.etalon.acidites * quantitePrelevee) / (this.volumeEquivalence / 1000);
  }

  // Burette : répétabilité de l'étalonnage + dispersion des titrages (type A sur la moyenne).
  get incertitudeEquivalence() {
    const relativeBurette = this.burette.incertitude / this.burette.volume;
    const n = this.equivalence.length;
    const typeA = n < 2 ? 0 : new Serie(this.equivalence).incertitudeTypeA / this.moyenneEquivalence;
    return this.volumeEquivalence * Math.sqrt(relativeBurette ** 2 + typeA ** 2);
  }

  // Une pesée par différence (tare puis masse) = 2 lectures de la balance.
  get grandeurs() {
    return [
      { symbole: "Veq", libelle: "Volume à l'équivalence (corrigé)", valeur: this.volumeEquivalence, incertitude: this.incertitudeEquivalence },
      { symbole: "Va", libelle: "Volume prélevé à la pipette", valeur: this.pipette.volume, incertitude: this.pipette.incertitude },
      { symbole: "V", libelle: "Volume de la fiole", valeur: this.fiole.volume, incertitude: this.fiole.incertitude },
      { symbole: "P", libelle: "Pureté de l'étalon", valeur: this.purete, incertitude: Incertitudes.limitesRectangulaires(this.demiEtenduePurete) },
      { symbole: "m", libelle: "Masse d'étalon pesée", valeur: this.masse, incertitude: Incertitudes.pourLectures(Incertitudes.resolution(this.resolutionBalance), 2) },
    ];
  }

  get incertitudeRelative() {
    return Incertitudes.composeeRelative(this.grandeurs.map(({ valeur, incertitude }) => ({ valeur, incertitude })));
  }

  get incertitude() {
    return this.incertitudeRelative * this.concentration;
  }

  // Part de chaque grandeur dans la variance relative, en %, de la plus forte à la plus faible.
  get contributions() {
    const variance = this.incertitudeRelative ** 2;
    return this.grandeurs
      .map(({ symbole, valeur, incertitude }) => ({ symbole, part: variance === 0 ? 0 : ((incertitude / valeur) ** 2 / variance) * 100 }))
      .sort((a, b) => b.part - a.part);
  }
}
