// Lecture d'un champ selon son type : un nombre, ou une liste de valeurs séparées par « ; » ou des espaces.
const LECTEURS_CHAMP = {
  nombre: (texte) => Nombre.lire(texte),
  liste: (texte) => {
    const valeurs = Nombre.lireListe(texte);
    return valeurs.length === 0 ? null : valeurs;
  },
};

// Calcul complet de l'étalonnage : concentration, incertitude élargie et bilan des contributions.
class OutilEtalonnageSolution extends Outil {
  constructor(definition, sources) {
    super(definition, sources);
    this.formulaire = creer("form", { attributs: { novalidate: "" } });
    this.formulaire.addEventListener("submit", (e) => e.preventDefault());
    this.formulaire.addEventListener("input", () => this.calculer());

    const champs = creer("div", { classe: "champs" });
    champs.append(this.#choixEtalon());
    for (const champ of definition.champs) {
      const label = creer("label", { html: champ.libelle, classe: champ.type === "liste" ? "champ-large" : undefined });
      const input = creer("input", { attributs: { name: champ.nom, inputmode: champ.type === "liste" ? "text" : "decimal", autocomplete: "off" } });
      if (champ.defaut) input.value = champ.defaut;
      if (champ.exemple) input.placeholder = champ.exemple;
      label.append(input);
      champs.append(label);
    }
    this.formulaire.append(champs);
    this.saisie.append(this.formulaire);
    this.vider();
  }

  // On tape un nom, un synonyme ou une formule : M (et z pour les étalons courants) se remplissent.
  #choixEtalon() {
    const id = `${this.definition.id}-etalon`;
    const bloc = creer("div", { classe: "champ-large champ-molecule" });
    const champ = creer("input", { attributs: { id, type: "search", autocomplete: "off", spellcheck: "false", placeholder: "Nom ou formule : HPK, acide oxalique, Na2CO3…" } });
    const liste = creer("ul", { classe: "suggestions", attributs: { id: `${id}-liste`, "aria-label": "Molécules trouvées" } });
    const zone = creer("div", { classe: "recherche-champ" });
    zone.append(champ, liste);
    this.descriptionEtalon = creer("p", { classe: "description-molecule", attributs: { "aria-live": "polite" } });
    bloc.append(creer("label", { texte: "Étalon", attributs: { for: id } }), zone, this.descriptionEtalon);

    new ListeSuggestions(champ, liste, {
      chercher: (texte) => Molecules.chercher(texte),
      rendre: (molecule) => [
        creer("span", { classe: "option-titre", texte: molecule.nom }),
        creer("span", { classe: "option-page", texte: OutilEtalonnageSolution.#decrire(molecule) }),
      ],
      choisir: (molecule) => {
        champ.value = molecule.nom === "Formule saisie" ? Formule.ecrire(molecule.formule) : molecule.nom;
        this.descriptionEtalon.textContent = OutilEtalonnageSolution.#decrire(molecule);
        const { elements } = this.formulaire;
        elements.masseMolaire.value = Nombre.formaterPrecis(Number(molecule.masseMolaire.toFixed(2)));
        elements.rapportStoechiometrique.value = Nombre.formaterPrecis(molecule.z ?? 1);
        this.formulaire.dispatchEvent(new Event("input"));
      },
      messageVide: "Aucune molécule trouvée. Tapez sa formule brute (C8H5KO4) ou saisissez M à la main.",
    });
    return bloc;
  }

  static #decrire(molecule) {
    const base = `${Formule.ecrire(molecule.formule)}, M = ${Nombre.formaterPrecis(Number(molecule.masseMolaire.toFixed(2)))} g/mol`;
    return molecule.z ? `${base}, z = ${Nombre.formaterPrecis(molecule.z)} avec ${Formule.ecrire(molecule.titrant)}` : base;
  }

  calculer() {
    try {
      const donnees = this.#lireChamps();
      if (donnees === null) return this.vider();
      this.#afficher(new EtalonnageSolution(donnees));
    } catch (erreur) {
      this.afficherErreur(erreur.message);
    }
  }

  // null tant qu'un champ est vide : on attend la saisie plutôt que d'afficher une erreur.
  #lireChamps() {
    const donnees = {};
    for (const champ of this.definition.champs) {
      const valeur = LECTEURS_CHAMP[champ.type](this.formulaire.elements[champ.nom].value);
      if (valeur === null) return null;
      donnees[champ.nom] = valeur;
    }
    return donnees;
  }

  #afficher(etalonnage) {
    const k = 2;
    const incertitude = etalonnage.incertitude;
    const resultat = Nombre.formaterAvecIncertitude(etalonnage.concentration, k * incertitude);
    const precis = (valeur) => Nombre.formaterPrecis(valeur);

    const calculs = [
      Outil.ligneResultat(
        "Cb",
        `${precis(etalonnage.rapportStoechiometrique)} × ${precis(etalonnage.masse)} × ${precis(etalonnage.purete)}/100 / ${precis(etalonnage.masseMolaire)} × ${precis(etalonnage.pipette.volume)} / ${precis(etalonnage.fiole.volume)} / ${precis(etalonnage.volumeEquivalence / 1000)}`,
        `${resultat.valeur} mol/L`,
      ),
      Outil.ligneResultat("u(Cb)", `${f(etalonnage.incertitudeRelative * 100)} % × Cb`, `${f(incertitude)} mol/L`),
      Outil.ligneResultat("U(Cb)", `${k} × u(Cb)`, `${resultat.incertitude} mol/L`),
    ];

    const principal = creer("p", { classe: "resultat-mesure" });
    principal.append(
      creer("span", { classe: "detail", texte: `Résultat (k = ${k})` }),
      creer("strong", { texte: `Cb = (${resultat.valeur} ± ${resultat.incertitude}) mol/L` }),
    );

    const lignes = [
      `ρ(eau à θ) = ${precis(etalonnage.masseVolumique)} g/mL`,
      `Veq corrigé = ${precis(etalonnage.moyenneEquivalence)} × ${precis(etalonnage.burette.volume)} / ${precis(etalonnage.volumeBurette)} = ${precis(etalonnage.volumeEquivalence)} mL`,
    ].map((texte) => creer("p", { classe: "detail", texte }));

    this.resultat.replaceChildren(...calculs, principal, ...lignes, this.#tableauGrandeurs(etalonnage), this.#bilan(etalonnage));
  }

  #tableauGrandeurs(etalonnage) {
    const tableau = creer("table", { classe: "tableau-grandeurs" });
    tableau.innerHTML = "<caption>Grandeurs d'entrée</caption><thead><tr><th scope=\"col\">Grandeur</th><th scope=\"col\">Valeur</th><th scope=\"col\">u</th><th scope=\"col\">u / valeur</th></tr></thead>";
    const corps = creer("tbody");
    for (const { symbole, libelle, valeur, incertitude } of etalonnage.grandeurs) {
      const ligne = creer("tr");
      const nom = creer("th", { attributs: { scope: "row", title: libelle } });
      nom.append(creer("var", { texte: symbole }), creer("span", { classe: "libelle-grandeur", texte: ` ${libelle}` }));
      ligne.append(
        nom,
        creer("td", { texte: Nombre.formaterPrecis(valeur) }),
        creer("td", { texte: f(incertitude) }),
        creer("td", { texte: `${f((incertitude / valeur) * 100)}\u00a0%` }),
      );
      corps.append(ligne);
    }
    tableau.append(corps);
    return tableau;
  }

  #bilan(etalonnage) {
    const bloc = creer("figure", { classe: "bilan" });
    bloc.append(creer("figcaption", { texte: "Bilan des contributions à la variance" }));
    const liste = creer("ul");
    for (const { symbole, part } of etalonnage.contributions) {
      const item = creer("li");
      const barre = creer("span", { classe: "barre-contribution" });
      barre.style.width = `${part}%`;
      const piste = creer("span", { classe: "piste-contribution" });
      piste.append(barre);
      item.append(creer("var", { texte: symbole }), piste, creer("span", { classe: "part", texte: `${f(part)}\u00a0%` }));
      liste.append(item);
    }
    bloc.append(liste);
    return bloc;
  }
}
