// ===========================================================================
// utils/format.js - petits outils d'affichage partagés par Liste, Detail et ScanRecu
// (AJOUT) Ce fichier est de nous. Les maquettes du guide affichent « 74,30 € » (virgule
//   française) et « 03/06 » pour une date ; le guide (6.6/6.7) utilisait toFixed(2),
//   qui donne « 74.30 » (point). On centralise le format ici pour qu'il soit identique
//   partout (un seul endroit à corriger, comme http() pour les appels API).
// ===========================================================================

// (AJOUT) Les 5 états d'une fiche, avec leur libellé lisible (écrans 2, 3 et 4 de la maquette).
//   Avant, ce tableau était écrit dans Liste.jsx ; Detail.jsx affichait « CR » tel quel.
export const ETAT = { CR: "Créée", CL: "Clôturée", VA: "Validée", MP: "Mise en paiement", RB: "Remboursée" };

// (AJOUT) 74.3 → « 74,30 € » (maquette écran 2 : « 74,30 € »).
export function euro(n) {
  return Number(n ?? 0).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
}

// (AJOUT) date ISO → « 03/06 » (maquette écran 3 : « 03/06, Péage A7, 12,30 € »).
export function jourMois(iso) {
  return new Date(iso).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" });
}

// (AJOUT) date ISO → « 03/06/2026 14:05 » (pour le panneau Historique).
export function dateHeure(iso) {
  return new Date(iso).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" });
}

// (AJOUT) noms des mois et années proposées dans les listes déroulantes (filtre de Liste, page NouvelleFiche)
export const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
export const anneesProposees = () => {
  const a = new Date().getFullYear();
  return [a - 2, a - 1, a];   // 2 ans en arrière et l'année en cours : une note de frais ne se crée pas dans le futur
};

// (AJOUT) les dates qu'on peut choisir pour une dépense d'une fiche : du 1er du mois jusqu'au dernier jour,
//   sans dépasser aujourd'hui (pas de dépense dans le futur). Sert aux attributs min et max d'un champ date.
//   new Date(année, mois, 0) donne le dernier jour du mois précédent le numéro donné : ici, celui du mois de la fiche.
export function bornesDate(mois) {
  const [annee, numero] = mois.split("-").map(Number);
  const dernierJour = String(new Date(annee, numero, 0).getDate()).padStart(2, "0");
  const finDuMois = `${mois}-${dernierJour}`;
  const aujourdhui = new Date().toLocaleDateString("fr-CA");   // « aaaa-mm-jj », comme la valeur d'un champ date
  return { min: `${mois}-01`, max: aujourdhui < finDuMois ? aujourdhui : finDuMois };
}

// (AJOUT) « 2026-06 » (format de la base) devient « 06-2026 » (format MM-AAAA affiché à l'écran, et saisi dans la recherche)
export const moisAffiche = (m) => (m ? `${m.slice(5)}-${m.slice(0, 4)}` : "");
