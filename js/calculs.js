// Calculs de chimie analytique, indépendants de l'interface.

function exigerNonNul(valeur, nom) {
  if (valeur === 0) {
    throw new Error(`${nom} doit être différent de 0 : on ne peut pas diviser par zéro.`);
  }
}

function exigerEntierPositif(valeur, nom) {
  if (!Number.isInteger(valeur) || valeur < 1) {
    throw new Error(`${nom} doit être un entier supérieur ou égal à 1.`);
  }
}

class Serie {
  constructor(valeurs) {
    if (valeurs.length < 2) {
      throw new Error("Il faut au moins 2 mesures pour calculer un écart-type.");
    }
    this.valeurs = valeurs;
  }

  get n() {
    return this.valeurs.length;
  }

  // ȳ = (1/n) Σ yi
  get moyenne() {
    return this.valeurs.reduce((somme, y) => somme + y, 0) / this.n;
  }

  // s = √( Σ(yi − ȳ)² / (n − 1) )
  get ecartType() {
    const moyenne = this.moyenne;
    const sommeCarres = this.valeurs.reduce((somme, y) => somme + (y - moyenne) ** 2, 0);
    return Math.sqrt(sommeCarres / (this.n - 1));
  }

  get coefficientVariation() {
    return Indicateurs.coefficientVariation(this.ecartType, this.moyenne);
  }

  get incertitudeTypeA() {
    return Incertitudes.typeA(this.ecartType, this.n);
  }

  // Erreur aléatoire de chaque mesure : yi − ȳ
  get ecartsAleatoires() {
    const moyenne = this.moyenne;
    return this.valeurs.map((y) => ({ valeur: y, ecart: y - moyenne }));
  }
}

// Régression linéaire par moindres carrés : y = a·x + b
class Etalonnage {
  constructor(points) {
    if (points.length < 3) {
      throw new Error("Il faut au moins 3 points d'étalonnage.");
    }
    if (new Set(points.map((p) => p.x)).size < 2) {
      throw new Error("Les concentrations doivent être différentes entre elles.");
    }
    this.points = points;
    this.#ajuster();
  }

  #ajuster() {
    const n = this.points.length;
    const moyX = this.points.reduce((s, p) => s + p.x, 0) / n;
    const moyY = this.points.reduce((s, p) => s + p.y, 0) / n;
    let sxx = 0;
    let sxy = 0;
    let syy = 0;
    for (const { x, y } of this.points) {
      sxx += (x - moyX) ** 2;
      sxy += (x - moyX) * (y - moyY);
      syy += (y - moyY) ** 2;
    }
    this.pente = sxy / sxx;
    this.ordonnee = moyY - this.pente * moyX;
    this.r2 = syy === 0 ? 1 : (sxy * sxy) / (sxx * syy);
    const sommeResidus = this.points.reduce(
      (s, p) => s + (p.y - this.signalPour(p.x)) ** 2,
      0,
    );
    // Écart-type résiduel s(y/x), n − 2 degrés de liberté
    this.ecartTypeResiduel = Math.sqrt(sommeResidus / (n - 2));
  }

  signalPour(x) {
    return this.pente * x + this.ordonnee;
  }

  // Concentration d'un échantillon à partir de son signal : x = (y − b) / a
  grandeurPour(signal) {
    exigerNonNul(this.pente, "La pente de la droite");
    return (signal - this.ordonnee) / this.pente;
  }
}

const Indicateurs = {
  // E = yi − yref
  erreurMesure(mesure, reference) {
    return mesure - reference;
  },

  biais(moyenne, reference) {
    return moyenne - reference;
  },

  biaisRelatif(moyenne, reference) {
    exigerNonNul(reference, "La valeur de référence");
    return ((moyenne - reference) / reference) * 100;
  },

  // R (%) = quantité retrouvée / quantité ajoutée × 100
  tauxRecouvrement(retrouvee, ajoutee) {
    exigerNonNul(ajoutee, "La quantité ajoutée");
    return (retrouvee / ajoutee) * 100;
  },

  coefficientVariation(ecartType, moyenne) {
    exigerNonNul(moyenne, "La moyenne");
    return (ecartType / moyenne) * 100;
  },

  // S = Δsignal / Δgrandeur
  sensibilite(signal1, signal2, grandeur1, grandeur2) {
    const deltaGrandeur = grandeur2 - grandeur1;
    exigerNonNul(deltaGrandeur, "Δ grandeur mesurée");
    return (signal2 - signal1) / deltaGrandeur;
  },

  // LD = 3,3 σ / pente
  limiteDetection(sigma, pente) {
    exigerNonNul(pente, "La pente");
    return (3.3 * sigma) / pente;
  },

  // LQ = 10 σ / pente
  limiteQuantification(sigma, pente) {
    exigerNonNul(pente, "La pente");
    return (10 * sigma) / pente;
  },
};

const Incertitudes = {
  // uA = s / √n
  typeA(ecartType, n) {
    exigerEntierPositif(n, "Le nombre de mesures n");
    return ecartType / Math.sqrt(n);
  },

  // Chaque lecture (zéro et fin d'une burette, tare et pesée, pipette utilisée deux fois)
  // apporte la même incertitude indépendante : elles s'additionnent en variance, d'où √n.
  certificat(incertitudeElargie, k, lectures = 1) {
    exigerNonNul(k, "Le facteur d'élargissement k");
    return (this.facteurLectures(lectures) * incertitudeElargie) / k;
  },

  // Loi triangulaire
  toleranceVerrerie(tolerance, lectures = 1) {
    return (this.facteurLectures(lectures) * tolerance) / Math.sqrt(6);
  },

  // Loi rectangulaire
  limitesRectangulaires(demiEtendue, lectures = 1) {
    return (this.facteurLectures(lectures) * demiEtendue) / Math.sqrt(3);
  },

  resolution(pas, lectures = 1) {
    return (this.facteurLectures(lectures) * pas) / Math.sqrt(12);
  },

  facteurLectures(lectures) {
    exigerEntierPositif(lectures, "Le nombre de lectures");
    return Math.sqrt(lectures);
  },

  ecartTemperature(temperatureHaute, temperatureBasse) {
    return Math.abs(temperatureHaute - temperatureBasse);
  },

  // u = √n × β × V × Δθ / √3
  temperature(coefficientDilatation, volume, temperatureHaute, temperatureBasse, lectures = 1) {
    const ecart = this.ecartTemperature(temperatureHaute, temperatureBasse);
    return (this.facteurLectures(lectures) * coefficientDilatation * volume * ecart) / Math.sqrt(3);
  },

  // Modèle additif (y = x1 + x2 − x3…) : uc(y) = √( Σ u(xi)² )
  composeeAdditive(incertitudes) {
    if (incertitudes.length === 0) throw new Error("Ajoutez au moins une source d'incertitude.");
    return Math.sqrt(incertitudes.reduce((somme, u) => somme + u ** 2, 0));
  },

  // Modèle multiplicatif (y = x1 × x2 / x3…) : uc(y)/y = √( Σ (u(xi)/xi)² )
  composeeRelative(sources) {
    if (sources.length === 0) throw new Error("Ajoutez au moins une source d'incertitude.");
    return Math.sqrt(
      sources.reduce((somme, { valeur, incertitude }) => {
        exigerNonNul(valeur, "Chaque valeur xi");
        return somme + (incertitude / valeur) ** 2;
      }, 0),
    );
  },

  // U(y) = k × uc(y)
  elargie(incertitudeComposee, k) {
    return k * incertitudeComposee;
  },
};

// Préparation de solutions. Volumes en litres, pureté en fraction décimale (0,98 pour 98 %).
const Preparation = {
  // Formule mère, concentration massique : m = t(A) × V × M(solide) / (a × P × M(A))
  masseDepuisMassique(concentrationMassique, volume, masseMolaireSolide, masseMolaireEspece, purete, coefficient) {
    exigerNonNul(masseMolaireEspece, "La masse molaire de l'espèce A");
    exigerNonNul(purete, "La pureté P");
    exigerNonNul(coefficient, "Le coefficient a");
    return (concentrationMassique * volume * masseMolaireSolide) / (coefficient * purete * masseMolaireEspece);
  },

  // Formule mère, concentration molaire : m = C(A) × V × M(solide) / (a × P)
  masseDepuisMolaire(concentrationMolaire, volume, masseMolaireSolide, purete, coefficient) {
    exigerNonNul(purete, "La pureté P");
    exigerNonNul(coefficient, "Le coefficient a");
    return (concentrationMolaire * volume * masseMolaireSolide) / (coefficient * purete);
  },

  // Cm × Vm = Cf × Vf, donc Vm = Cf × Vf / Cm
  volumeMere(concentrationMere, concentrationFille, volumeFille) {
    exigerNonNul(concentrationMere, "La concentration de la solution mère");
    if (concentrationFille > concentrationMere) {
      throw new Error("La solution fille doit être moins concentrée que la solution mère : une dilution diminue la concentration.");
    }
    return (concentrationFille * volumeFille) / concentrationMere;
  },

  // F = Cm / Cf = Vf / Vm, sans unité et supérieur à 1
  facteurDilution(concentrationMere, concentrationFille) {
    exigerNonNul(concentrationFille, "La concentration de la solution fille");
    return concentrationMere / concentrationFille;
  },

  // Solution commerciale : tm = ρ × P(%) / 100 avec ρ = 1000 × d (g/L), soit tm = 10 × P(%) × d
  concentrationMassiqueCommerciale(pourcentageMassique, densite) {
    return 10 * pourcentageMassique * densite;
  },

  concentrationMolaireCommerciale(pourcentageMassique, densite, masseMolaire) {
    exigerNonNul(masseMolaire, "La masse molaire");
    return this.concentrationMassiqueCommerciale(pourcentageMassique, densite) / masseMolaire;
  },
};

const Chromatographie = {
  // Rf = d / D, avec 0 < Rf < 1
  rapportFrontal(distanceSolute, distanceFront) {
    if (distanceFront <= 0) throw new Error("La distance parcourue par le front du solvant D doit être positive.");
    if (distanceSolute > distanceFront) {
      throw new Error("Le soluté ne peut pas aller plus loin que le front du solvant : d doit être inférieure à D.");
    }
    return distanceSolute / distanceFront;
  },

  // N = 5,54 × (tR / w1/2)², tR et w1/2 dans la même unité
  nombrePlateaux(tempsRetention, largeurMiHauteur) {
    exigerNonNul(largeurMiHauteur, "La largeur à mi-hauteur");
    return 5.54 * (tempsRetention / largeurMiHauteur) ** 2;
  },

  // H = L / N
  hauteurPlateau(longueur, plateaux) {
    exigerNonNul(plateaux, "Le nombre de plateaux N");
    return longueur / plateaux;
  },

  // h = H / dp, hauteur réduite : état de la colonne
  hauteurReduite(hauteurPlateau, diametreParticules) {
    exigerNonNul(diametreParticules, "Le diamètre des particules dp");
    return hauteurPlateau / diametreParticules;
  },

  // R = 1,18 × (tR2 − tR1) / (w1/2(1) + w1/2(2))
  resolution(tempsRetention1, tempsRetention2, largeur1, largeur2) {
    exigerNonNul(largeur1 + largeur2, "La somme des largeurs à mi-hauteur");
    return (1.18 * Math.abs(tempsRetention2 - tempsRetention1)) / (largeur1 + largeur2);
  },

  // Équation de résolution : R = (√N / 4) × ((α − 1) / α) × (k / (k + 1))
  facteursResolution(plateaux, selectivite, retention) {
    exigerNonNul(selectivite, "La sélectivité α");
    if (retention <= -1) throw new Error("Le facteur de rétention k doit être positif.");
    return {
      efficacite: Math.sqrt(plateaux) / 4,
      selectivite: (selectivite - 1) / selectivite,
      retention: retention / (retention + 1),
    };
  },

  resolutionPurnell(plateaux, selectivite, retention) {
    const facteurs = this.facteursResolution(plateaux, selectivite, retention);
    return facteurs.efficacite * facteurs.selectivite * facteurs.retention;
  },

  // k = (tR − t0) / t0
  facteurRetention(tempsRetention, tempsMort) {
    exigerNonNul(tempsMort, "Le temps mort t0");
    return (tempsRetention - tempsMort) / tempsMort;
  },

  // α = k2 / k1, le composé 2 étant le plus retenu
  selectivite(retention1, retention2) {
    exigerNonNul(retention1, "Le facteur de rétention k1");
    return retention2 / retention1;
  },

  // K = Cs / Cm
  coefficientPartage(concentrationStationnaire, concentrationMobile) {
    exigerNonNul(concentrationMobile, "La concentration dans la phase mobile Cm");
    return concentrationStationnaire / concentrationMobile;
  },

  // Étalonnage externe à un seul étalon : (C)éch = (A)éch / (A)ét × (C)ét
  concentrationUnEtalon(aireEchantillon, aireEtalon, concentrationEtalon) {
    exigerNonNul(aireEtalon, "L'aire du pic de l'étalon");
    return (aireEchantillon / aireEtalon) * concentrationEtalon;
  },
};

// Verdict commun aux tests de Grubbs et de Dixon.
const Verdict = {
  CONSERVEE: "conservee",
  DOUTEUSE: "douteuse",
  ABERRANTE: "aberrante",

  depuis(statistique, [critique5, critique1]) {
    if (statistique > critique1) return this.ABERRANTE;
    if (statistique > critique5) return this.DOUTEUSE;
    return this.CONSERVEE;
  },
};

class TestsAberrants {
  constructor(valeurs) {
    if (valeurs.length < 3) {
      throw new Error("Il faut au moins 3 mesures pour rechercher une valeur aberrante.");
    }
    this.serie = new Serie(valeurs);
    this.triees = [...valeurs].sort((a, b) => a - b);
  }

  // G = |y suspecte − ȳ| / s, la valeur suspecte étant la plus éloignée de la moyenne
  grubbs() {
    const n = this.serie.n;
    const critiques = TABLE_GRUBBS[n];
    if (!critiques) throw new Error(`Le test de Grubbs est tabulé de n = 3 à n = 40 (ici n = ${n}).`);
    const { moyenne, ecartType } = this.serie;
    if (ecartType === 0) throw new Error("Toutes les mesures sont identiques : aucune valeur n'est suspecte.");
    const suspecte = this.serie.valeurs.reduce((pire, y) =>
      Math.abs(y - moyenne) > Math.abs(pire - moyenne) ? y : pire,
    );
    const statistique = Math.abs(suspecte - moyenne) / ecartType;
    return { suspecte, moyenne, ecartType, statistique, critiques, verdict: Verdict.depuis(statistique, critiques) };
  }

  // Rapport de Dixon r10, r11, r21 ou r22 selon n, calculé aux deux extrémités.
  dixon() {
    const n = this.triees.length;
    const critiques = TABLE_DIXON[n];
    if (!critiques) throw new Error(`Le test de Dixon est tabulé de n = 3 à n = 25 (ici n = ${n}).`);
    const x = this.triees;
    const etendue = x[n - 1] - x[0];
    if (etendue === 0) throw new Error("Toutes les mesures sont identiques : aucune valeur n'est suspecte.");

    const [ecartBas, denominateurBas, ecartHaut, denominateurHaut] = this.#termesDixon(x, n);
    const basse = { suspecte: x[0], statistique: ecartBas / denominateurBas };
    const haute = { suspecte: x[n - 1], statistique: ecartHaut / denominateurHaut };
    const retenue = haute.statistique >= basse.statistique ? haute : basse;
    return { ...retenue, critiques, verdict: Verdict.depuis(retenue.statistique, critiques), rapport: this.#nomRapport(n) };
  }

  #termesDixon(x, n) {
    const d = n - 1;
    if (n <= 7) return [x[1] - x[0], x[d] - x[0], x[d] - x[d - 1], x[d] - x[0]];
    if (n <= 10) return [x[1] - x[0], x[d - 1] - x[0], x[d] - x[d - 1], x[d] - x[1]];
    if (n <= 13) return [x[2] - x[0], x[d - 1] - x[0], x[d] - x[d - 2], x[d] - x[1]];
    return [x[2] - x[0], x[d - 2] - x[0], x[d] - x[d - 2], x[d] - x[2]];
  }

  #nomRapport(n) {
    if (n <= 7) return "r10";
    if (n <= 10) return "r11";
    if (n <= 13) return "r21";
    return "r22";
  }
}
