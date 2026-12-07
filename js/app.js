// Chaque rubrique a son menu déroulant dans la barre du haut.
const RUBRIQUES = [
  {
    id: "mesure",
    titre: "Erreurs de mesure, indicateurs qualité, incertitude de mesure",
    pages: [PAGE_ERREURS, PAGE_QUALITE, PAGE_INCERTITUDE, PAGE_ETALONNAGE_SOLUTION],
  },
  {
    id: "solutions",
    titre: "Préparation de solutions",
    pages: [PAGE_DISSOLUTION, PAGE_DILUTION],
  },
  {
    id: "chromatographie",
    titre: "Chromatographie",
    pages: [PAGE_CHROMATOGRAMME, PAGE_QUANTITATIF],
  },
];

const PAGES = RUBRIQUES.flatMap((rubrique) => rubrique.pages);

// Les identifiants servent d'ancres et de cibles aux boutons : un doublon casserait la navigation.
const IDENTIFIANTS = PAGES.flatMap((page) => [page.id, ...page.outils.map((outil) => outil.id)]);
const DOUBLONS = IDENTIFIANTS.filter((id, index) => IDENTIFIANTS.indexOf(id) !== index);
if (DOUBLONS.length > 0) throw new Error(`Identifiants en double dans le catalogue : ${DOUBLONS.join(", ")}`);

const TYPES_OUTILS = {
  formule: OutilFormule,
  serie: OutilSerie,
  ecarts: OutilEcarts,
  aberrants: OutilAberrants,
  etalonnage: OutilEtalonnage,
  composee: OutilComposee,
  etalonnageSolution: OutilEtalonnageSolution,
};

// Liste des pages d'une rubrique et de leur contenu, partagée par le menu et l'accueil.
function plan(rubrique, classe) {
  const conteneur = creer("div", { classe });
  for (const page of rubrique.pages) {
    const colonne = creer("div", { classe: "plan-colonne" });
    const titre = creer("a", { classe: "plan-page", texte: page.titre, attributs: { href: `#/${page.id}` } });
    const liste = creer("ul");
    for (const outil of page.outils) {
      const item = creer("li");
      item.append(creer("a", { texte: outil.titre, attributs: { href: lienOutil(page, outil) } }));
      liste.append(item);
    }
    colonne.append(titre, liste);
    conteneur.append(colonne);
  }
  return conteneur;
}

function onglets(rubrique) {
  const nav = creer("nav", { classe: "onglets", attributs: { "aria-label": rubrique.titre } });
  for (const page of rubrique.pages) {
    nav.append(creer("a", { texte: page.titre, attributs: { href: `#/${page.id}`, "data-lien-page": page.id } }));
  }
  return nav;
}

function construirePage(rubrique, page, sources) {
  const section = creer("section", { classe: "page", attributs: { "aria-labelledby": `titre-${page.id}` } });
  section.append(onglets(rubrique), creer("h1", { texte: page.titre, attributs: { id: `titre-${page.id}` } }));

  const disposition = creer("div", { classe: "page-disposition" });
  const sommaire = creer("nav", { classe: "sommaire", attributs: { "aria-label": `Contenu : ${page.titre}` } });
  const liste = creer("ul");
  const outils = creer("div", { classe: "outils" });
  for (const definition of page.outils) {
    const item = creer("li");
    item.append(creer("a", { texte: definition.titre, attributs: { href: lienOutil(page, definition) } }));
    liste.append(item);
    outils.append(new TYPES_OUTILS[definition.type](definition, sources, page).element);
  }
  sommaire.append(liste);
  disposition.append(sommaire, outils);
  section.append(disposition);
  return section;
}

function construireAccueil() {
  const section = creer("section", { classe: "accueil" });
  section.append(
    creer("h1", { texte: "Calculs de chimie analytique" }),
    creer("p", { classe: "chapeau", texte: "Tapez ou collez vos valeurs : le résultat s'affiche aussitôt, avec le détail du calcul. Virgule ou point pour les décimales." }),
    document.getElementById("recherche-accueil-modele").content.cloneNode(true),
  );
  for (const rubrique of RUBRIQUES) {
    section.append(creer("h2", { classe: "plan-titre", texte: rubrique.titre }), plan(rubrique, "plan"));
  }
  return section;
}

function construireMenus() {
  const conteneur = document.getElementById("menus");
  for (const rubrique of RUBRIQUES) {
    const menu = creer("div", { classe: "menu" });
    const bouton = creer("button", {
      classe: "menu-bouton",
      html: `${rubrique.titre}<svg class="chevron" viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.5 6 6.5 11 1.5"/></svg>`,
      attributs: { type: "button", "aria-expanded": "false", "aria-controls": `menu-${rubrique.id}` },
    });
    const panneau = creer("div", { classe: "menu-panneau", attributs: { id: `menu-${rubrique.id}`, hidden: "" } });
    panneau.append(plan(rubrique, "plan"));
    menu.append(bouton, panneau);
    conteneur.append(menu);
    new MenuDeroulant(bouton, panneau);
  }
}

function demarrer() {
  const sources = new Sources();
  const vues = new Map([["", construireAccueil()]]);
  for (const rubrique of RUBRIQUES) {
    for (const page of rubrique.pages) vues.set(page.id, construirePage(rubrique, page, sources));
  }
  document.querySelector("main").append(...vues.values());

  construireMenus();
  new Recherche(document.getElementById("recherche"), document.getElementById("recherche-liste"), PAGES);
  new Recherche(document.getElementById("recherche-accueil"), document.getElementById("recherche-accueil-liste"), PAGES);
  new Routeur(vues).afficher();
}

demarrer();
