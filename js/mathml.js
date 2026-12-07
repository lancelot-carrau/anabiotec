// Petites briques pour écrire les formules en MathML sans répéter les balises.
const M = {
  formule: (...contenu) => `<math display="block">${contenu.join("")}</math>`,
  i: (nom) => `<mi>${nom}</mi>`,
  n: (nombre) => `<mn>${nombre}</mn>`,
  o: (operateur) => `<mo>${operateur}</mo>`,
  t: (texte) => `<mtext>${texte}</mtext>`,
  ligne: (...contenu) => `<mrow>${contenu.join("")}</mrow>`,
  indice: (base, indice) => `<msub>${base}${indice}</msub>`,
  exposant: (base, exposant) => `<msup>${base}${exposant}</msup>`,
  fraction: (haut, bas) => `<mfrac>${haut}${bas}</mfrac>`,
  racine: (...contenu) => `<msqrt>${contenu.join("")}</msqrt>`,
  parentheses: (...contenu) => `<mrow><mo>(</mo>${contenu.join("")}<mo>)</mo></mrow>`,
  somme: () =>
    '<munderover><mo movablelimits="false">∑</mo><mrow><mi>i</mi><mo>=</mo><mn>1</mn></mrow><mi>n</mi></munderover>',
};

M.yi = M.indice(M.i("y"), M.i("i"));
M.yref = M.indice(M.i("y"), M.i("ref"));
// « ȳ » précomposé : la barre de <mover> ne s'affiche pas avec toutes les polices mathématiques.
M.ybarre = M.i("ȳ");
M.xi = M.indice(M.i("x"), M.i("i"));
M.u = (argument) => M.ligne(M.i("u"), M.parentheses(argument));
M.uc = M.ligne(M.indice(M.i("u"), M.i("c")), M.parentheses(M.i("y")));
