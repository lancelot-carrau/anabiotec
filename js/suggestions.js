// Champ texte avec liste de suggestions mise à jour à chaque frappe (motif ARIA combobox).
// chercher(texte) → résultats ; rendre(résultat) → nœuds de l'option ; choisir(résultat) à la sélection.
class ListeSuggestions {
  constructor(champ, liste, { chercher, rendre, choisir, messageVide }) {
    this.champ = champ;
    this.liste = liste;
    this.chercher = chercher;
    this.rendre = rendre;
    this.choisir = choisir;
    this.messageVide = messageVide;
    this.resultats = [];
    this.actif = -1;

    champ.setAttribute("role", "combobox");
    champ.setAttribute("aria-autocomplete", "list");
    champ.setAttribute("aria-controls", liste.id);
    champ.setAttribute("aria-expanded", "false");
    liste.setAttribute("role", "listbox");
    liste.hidden = true;

    champ.addEventListener("input", () => this.#mettreAJour());
    champ.addEventListener("focus", () => this.#mettreAJour());
    champ.addEventListener("keydown", (e) => this.#clavier(e));
    champ.addEventListener("blur", () => setTimeout(() => this.fermer(), 150));
  }

  #mettreAJour() {
    if (this.champ.value.trim() === "") return this.fermer();
    this.resultats = this.chercher(this.champ.value);
    this.actif = this.resultats.length > 0 ? 0 : -1;
    this.#afficher();
  }

  #afficher() {
    this.liste.replaceChildren();
    if (this.resultats.length === 0) this.liste.append(creer("li", { classe: "aucun", texte: this.messageVide }));
    this.resultats.forEach((resultat, i) => {
      const option = creer("li", {
        attributs: { role: "option", id: `${this.liste.id}-${i}`, "aria-selected": String(i === this.actif) },
      });
      option.append(...this.rendre(resultat));
      option.addEventListener("mousedown", (e) => {
        e.preventDefault();
        this.#selectionner(resultat);
      });
      this.liste.append(option);
    });
    this.liste.hidden = false;
    this.champ.setAttribute("aria-expanded", "true");
    if (this.actif >= 0) this.champ.setAttribute("aria-activedescendant", `${this.liste.id}-${this.actif}`);
    else this.champ.removeAttribute("aria-activedescendant");
  }

  #clavier(e) {
    if (this.liste.hidden || this.resultats.length === 0) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const pas = e.key === "ArrowDown" ? 1 : -1;
      this.actif = (this.actif + pas + this.resultats.length) % this.resultats.length;
      this.#afficher();
    } else if (e.key === "Enter" && this.actif >= 0) {
      e.preventDefault();
      this.#selectionner(this.resultats[this.actif]);
    } else if (e.key === "Escape") {
      this.fermer();
    }
  }

  #selectionner(resultat) {
    this.fermer();
    this.choisir(resultat);
  }

  fermer() {
    this.liste.hidden = true;
    this.champ.setAttribute("aria-expanded", "false");
    this.champ.removeAttribute("aria-activedescendant");
  }
}
