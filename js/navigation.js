const normaliser = (texte) =>
  texte.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

// Mots d'un texte normalisé : « écart-type » donne « ecart » et « type ».
const mots = (texte) => normaliser(texte).split(/[^\p{L}\p{N}]+/u).filter(Boolean);

// Un terme correspond s'il commence un des mots : « b » trouve « biais », pas « ordonnée ».
const commenceUnMot = (listeMots, terme) => listeMots.some((mot) => mot.startsWith(terme));

const lienOutil = (page, outil) => `#/${page.id}/${outil.id}`;

// Va vers un lien interne, même si c'est déjà l'adresse courante (pour remontrer l'outil).
function allerA(lien) {
  if (location.hash === lien) window.dispatchEvent(new HashChangeEvent("hashchange"));
  else location.hash = lien;
}

// Adresses : #/ (accueil), #/page, #/page/outil.
class Routeur {
  constructor(vues) {
    this.vues = vues;
    window.addEventListener("hashchange", () => this.afficher());
  }

  afficher() {
    const [, pageId = "", outilId] = location.hash.split("/");
    const vue = this.vues.get(pageId) ?? this.vues.get("");
    for (const [id, element] of this.vues) element.hidden = element !== vue;
    for (const lien of document.querySelectorAll("[data-lien-page]")) {
      if (lien.dataset.lienPage === pageId) lien.setAttribute("aria-current", "page");
      else lien.removeAttribute("aria-current");
    }
    const cible = outilId && document.getElementById(outilId);
    if (cible) this.#montrer(cible);
    else window.scrollTo(0, 0);
  }

  #montrer(outil) {
    outil.scrollIntoView({ block: "start" });
    outil.focus({ preventScroll: true });
    outil.classList.remove("signale");
    void outil.offsetWidth; // relance l'animation si on revient sur le même outil
    outil.classList.add("signale");
  }
}

class MenuDeroulant {
  constructor(bouton, panneau) {
    this.bouton = bouton;
    this.panneau = panneau;
    bouton.addEventListener("click", () => this.basculer(bouton.getAttribute("aria-expanded") !== "true"));
    panneau.addEventListener("click", (e) => {
      if (e.target.closest("a")) this.basculer(false);
    });
    document.addEventListener("click", (e) => {
      if (!bouton.contains(e.target) && !panneau.contains(e.target)) this.basculer(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !panneau.hidden) {
        this.basculer(false);
        bouton.focus();
      }
    });
  }

  basculer(ouvert) {
    this.bouton.setAttribute("aria-expanded", String(ouvert));
    this.panneau.hidden = !ouvert;
  }
}

// Champ de recherche avec liste de suggestions (motif ARIA combobox).
class Recherche {
  static MAX_RESULTATS = 8;

  constructor(champ, liste, pages) {
    this.champ = champ;
    this.liste = liste;
    this.actif = -1;
    this.index = pages.flatMap((page) =>
      page.outils.map((outil) => ({
        titre: outil.titre,
        page: page.titre,
        lien: lienOutil(page, outil),
        motsTitre: mots(outil.titre),
        motsTexte: mots(`${outil.titre} ${outil.motsCles} ${page.titre}`),
      })),
    );
    champ.addEventListener("input", () => this.#chercher());
    champ.addEventListener("focus", () => this.#chercher());
    champ.addEventListener("keydown", (e) => this.#clavier(e));
    champ.addEventListener("blur", () => setTimeout(() => this.#fermer(), 150));
  }

  #chercher() {
    const termes = mots(this.champ.value);
    if (termes.length === 0) return this.#fermer();
    this.resultats = this.index
      .filter((entree) => termes.every((terme) => commenceUnMot(entree.motsTexte, terme)))
      .sort((a, b) => this.#pertinence(b, termes) - this.#pertinence(a, termes))
      .slice(0, Recherche.MAX_RESULTATS);
    this.actif = this.resultats.length > 0 ? 0 : -1;
    this.#afficher();
  }

  #pertinence(entree, termes) {
    return termes.filter((terme) => commenceUnMot(entree.motsTitre, terme)).length;
  }

  #afficher() {
    this.liste.replaceChildren();
    if (this.resultats.length === 0) {
      this.liste.append(creer("li", { classe: "aucun", texte: "Aucun calcul ne correspond. Essayez « biais », « LQ » ou « type B »." }));
    }
    this.resultats.forEach((resultat, i) => {
      const option = creer("li", {
        attributs: { role: "option", id: `${this.liste.id}-${i}`, "aria-selected": String(i === this.actif) },
      });
      option.append(creer("span", { classe: "option-titre", texte: resultat.titre }), creer("span", { classe: "option-page", texte: resultat.page }));
      option.addEventListener("mousedown", (e) => {
        e.preventDefault();
        this.#aller(resultat);
      });
      this.liste.append(option);
    });
    this.liste.hidden = false;
    this.champ.setAttribute("aria-expanded", "true");
    if (this.actif >= 0) this.champ.setAttribute("aria-activedescendant", `${this.liste.id}-${this.actif}`);
    else this.champ.removeAttribute("aria-activedescendant");
  }

  #clavier(e) {
    if (this.liste.hidden || !this.resultats?.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const pas = e.key === "ArrowDown" ? 1 : -1;
      this.actif = (this.actif + pas + this.resultats.length) % this.resultats.length;
      this.#afficher();
    } else if (e.key === "Enter" && this.actif >= 0) {
      e.preventDefault();
      this.#aller(this.resultats[this.actif]);
    } else if (e.key === "Escape") {
      this.#fermer();
    }
  }

  #aller(resultat) {
    this.champ.value = "";
    this.#fermer();
    allerA(resultat.lien);
  }

  #fermer() {
    this.liste.hidden = true;
    this.champ.setAttribute("aria-expanded", "false");
    this.champ.removeAttribute("aria-activedescendant");
  }
}
