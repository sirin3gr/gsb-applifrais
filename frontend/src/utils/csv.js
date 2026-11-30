// ===========================================================================
// utils/csv.js - fabrique un fichier CSV et le télécharge depuis le navigateur
// (AJOUT) Ce fichier est de nous : le guide ne parle pas de l'export. Il vient du TP Debug
//   (le comptable exportait la liste des fiches) et sert ici à Liste.jsx.
// Pourquoi ce format : un CSV pour Excel en français utilise « ; » entre les colonnes
//   (la virgule sert déjà aux décimales) et doit commencer par un BOM, sinon les accents
//   (« État », « € ») s'affichent mal.
// ===========================================================================

// (AJOUT) une cellule qui contient « ; », un guillemet ou un retour à la ligne est mise entre guillemets.
//   Un guillemet dans le texte s'écrit en le doublant.
function cellule(valeur) {
  const texte = String(valeur ?? "");
  if (/[";\n]/.test(texte)) return `"${texte.replace(/"/g, '""')}"`;
  return texte;
}

// (AJOUT) entetes : la liste des titres de colonnes. lignes : une liste de listes (une par fiche).
export function telechargerCsv(nomFichier, entetes, lignes) {
  const contenu = [entetes, ...lignes].map((ligne) => ligne.map(cellule).join(";")).join("\r\n");
  // « \uFEFF » = le BOM : il dit à Excel que le fichier est en UTF-8
  const blob = new Blob(["\uFEFF" + contenu + "\r\n"], { type: "text/csv;charset=utf-8" });
  // On crée un lien invisible vers le fichier, on clique dessus, puis on le supprime.
  const lien = document.createElement("a");
  lien.href = URL.createObjectURL(blob);
  lien.download = nomFichier;
  document.body.appendChild(lien);
  lien.click();
  lien.remove();
  URL.revokeObjectURL(lien.href);
}
