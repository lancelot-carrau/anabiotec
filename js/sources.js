// Valeurs calculées par un outil (série, étalonnage, incertitude composée…)
// et reprises dans un autre par un bouton « Reprendre ».
class Sources {
  #valeurs = new Map();

  publier(nom, valeurs) {
    this.#valeurs.set(nom, valeurs);
    for (const bouton of document.querySelectorAll(`[data-source="${nom}"]`)) {
      bouton.disabled = valeurs === null;
    }
  }

  reprendre(nom, formulaire) {
    const valeurs = this.#valeurs.get(nom);
    if (valeurs) remplirFormulaire(formulaire, valeurs);
  }
}
