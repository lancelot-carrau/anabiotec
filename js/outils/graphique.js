// Droite d'étalonnage tracée sur une trame de points (SVG).
class Graphique {
  static LARGEUR = 400;
  static HAUTEUR = 280;
  static MARGE = { gauche: 52, droite: 14, haut: 14, bas: 40 };
  static SVG = "http://www.w3.org/2000/svg";
  static compteur = 0;

  constructor() {
    // Identifiants de motifs uniques au cas où plusieurs graphiques coexistent.
    this.prefixe = `papier-${Graphique.compteur++}`;
    this.svg = document.createElementNS(Graphique.SVG, "svg");
    this.svg.setAttribute("viewBox", `0 0 ${Graphique.LARGEUR} ${Graphique.HAUTEUR}`);
    this.svg.setAttribute("role", "img");
    this.svg.setAttribute("aria-label", "Droite d'étalonnage");
    this.svg.classList.add("graphique");
    this.vider();
  }

  vider() {
    this.svg.replaceChildren();
    this.#cadre();
    this.#texte(Graphique.LARGEUR / 2, Graphique.HAUTEUR / 2 - 10, "Collez vos points :", "vide");
    this.#texte(Graphique.LARGEUR / 2, Graphique.HAUTEUR / 2 + 10, "la droite se trace ici", "vide");
  }

  // echantillon : point {x, y} facultatif, lu sur la droite.
  tracer(etalonnage, echantillon = null) {
    this.svg.replaceChildren();
    this.#cadre();
    const xs = etalonnage.points.map((p) => p.x);
    const ys = etalonnage.points.map((p) => p.y).concat(xs.map((x) => etalonnage.signalPour(x)));
    const xMin = Math.min(...xs);
    const xMax = Math.max(...xs);
    const bornesX = echantillon ? [...xs, echantillon.x] : xs;
    const bornesY = echantillon ? [...ys, echantillon.y] : ys;
    const echelleX = this.#echelle(Math.min(0, ...bornesX), Math.max(...bornesX), "x");
    const echelleY = this.#echelle(Math.min(0, ...bornesY), Math.max(...bornesY), "y");

    this.#graduations(echelleX, echelleY);
    this.#element("line", {
      x1: echelleX.vers(xMin), y1: echelleY.vers(etalonnage.signalPour(xMin)),
      x2: echelleX.vers(xMax), y2: echelleY.vers(etalonnage.signalPour(xMax)),
      class: "droite",
    });
    for (const { x, y } of etalonnage.points) {
      this.#element("circle", { cx: echelleX.vers(x), cy: echelleY.vers(y), r: 4.5, class: "point" });
    }
    if (echantillon) {
      this.#element("circle", { cx: echelleX.vers(echantillon.x), cy: echelleY.vers(echantillon.y), r: 6, class: "echantillon" });
    }
    const { gauche, bas } = Graphique.MARGE;
    const milieuY = (Graphique.HAUTEUR - bas) / 2;
    this.#texte((gauche + Graphique.LARGEUR) / 2, Graphique.HAUTEUR - 6, "Grandeur mesurée (concentration)", "axe");
    this.#texte(14, milieuY, "Signal", "axe").setAttribute("transform", `rotate(-90 14 ${milieuY})`);
  }

  #echelle(min, max, axe) {
    const { gauche, droite, haut, bas } = Graphique.MARGE;
    const etendue = max - min || 1;
    const [debut, fin] = axe === "x"
      ? [gauche, Graphique.LARGEUR - droite]
      : [Graphique.HAUTEUR - bas, haut];
    return {
      min,
      max: min + etendue,
      vers: (v) => debut + ((v - min) / etendue) * (fin - debut),
    };
  }

  #graduations(echelleX, echelleY) {
    const { gauche, bas } = Graphique.MARGE;
    const pas = 4;
    for (let i = 0; i <= pas; i++) {
      const vx = echelleX.min + ((echelleX.max - echelleX.min) * i) / pas;
      const vy = echelleY.min + ((echelleY.max - echelleY.min) * i) / pas;
      this.#texte(echelleX.vers(vx), Graphique.HAUTEUR - bas + 16, f(vx), "graduation");
      this.#texte(gauche - 6, echelleY.vers(vy) + 4, f(vy), "graduation").setAttribute("text-anchor", "end");
    }
  }

  // Trame de points : un point tous les 5 unités, un point marqué tous les 25.
  #cadre() {
    const { gauche, droite, haut, bas } = Graphique.MARGE;
    const fin = `${this.prefixe}-fin`;
    const fort = `${this.prefixe}-fort`;
    const defs = this.#element("defs", {});
    defs.innerHTML = `
      <pattern id="${fin}" width="5" height="5" patternUnits="userSpaceOnUse" x="${gauche}" y="${haut}">
        <circle cx="0.6" cy="0.6" r="0.6" class="point-trame"/>
      </pattern>
      <pattern id="${fort}" width="25" height="25" patternUnits="userSpaceOnUse" x="${gauche}" y="${haut}">
        <rect width="25" height="25" fill="url(#${fin})"/>
        <circle cx="0.9" cy="0.9" r="0.9" class="point-trame-fort"/>
      </pattern>`;
    this.#element("rect", {
      x: gauche, y: haut,
      width: Graphique.LARGEUR - gauche - droite,
      height: Graphique.HAUTEUR - haut - bas,
      fill: `url(#${fort})`,
    });
  }

  #texte(x, y, contenu, classe) {
    const texte = this.#element("text", { x, y, class: classe });
    texte.textContent = contenu;
    return texte;
  }

  #element(nom, attributs) {
    const element = document.createElementNS(Graphique.SVG, nom);
    for (const [cle, valeur] of Object.entries(attributs)) element.setAttribute(cle, valeur);
    this.svg.append(element);
    return element;
  }
}
