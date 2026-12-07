const Nombre = {
  formateur: new Intl.NumberFormat("fr-FR", { maximumSignificantDigits: 4 }),
  formateurPrecis: new Intl.NumberFormat("fr-FR", { maximumSignificantDigits: 6, useGrouping: false }),

  // Renvoie null si le texte est vide ; lève une erreur s'il n'est pas un nombre.
  lire(texte) {
    const propre = texte.trim().replace(/\s/g, "").replace(",", ".");
    if (propre === "") return null;
    const valeur = Number(propre);
    if (!Number.isFinite(valeur)) {
      throw new Error(`« ${texte.trim()} » n'est pas un nombre.`);
    }
    return valeur;
  },

  // Une liste collée depuis Excel ou tapée : séparateurs = retours à la ligne, espaces, tabulations, « ; ».
  lireListe(texte) {
    return texte
      .split(/[\s;]+/)
      .filter((morceau) => morceau !== "")
      .map((morceau) => this.lire(morceau));
  },

  formater(valeur) {
    return this.formateur.format(valeur);
  },

  formaterPrecis(valeur) {
    return this.formateurPrecis.format(valeur);
  },
};

const f = (valeur) => Nombre.formater(valeur);
