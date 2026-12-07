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

  #choixEtalon() {
    const label = creer("label", { classe: "champ-large", texte: "Étalon" });
    const select = creer("select", { attributs: { name: "etalon" } });
    for (const [cle, etalon] of Object.entries(ETALONS)) {
      select.append(creer("option", { texte: `${etalon.nom} (M = ${f(etalon.masseMolaire)} g/mol)`, attributs: { value: cle } }));
    }
    label.append(select);
    return label;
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
    const donnees = { etalon: this.formulaire.elements.etalon.value };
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
    const { acidites, masseMolaire } = etalonnage.etalon;

    const calculs = [
      Outil.ligneResultat(
        "Cb",
        `${acidites} × ${precis(etalonnage.masse)} × ${precis(etalonnage.purete)}/100 / ${precis(masseMolaire)} × ${precis(etalonnage.pipette.volume)} / ${precis(etalonnage.fiole.volume)} / ${precis(etalonnage.volumeEquivalence / 1000)}`,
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
