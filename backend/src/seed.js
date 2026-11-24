// ===========================================================================
// seed.js — remplit la base avec un jeu de test (npm run seed)
// [GUIDE] Le guide cite ce fichier ("seed.js # jeu de test" dans l'arborescence,
//   script `npm run seed`) mais n'en donne pas le code.
// [AJOUT] Le contenu est de nous : le barème (4 types), 4 comptes (3 visiteurs dont
//   Bunisset, Cottet, Tusseau, + la comptable Lacombe) et 7 fiches dans tous les états.
//   Le prénom de Tusseau, les emails et le mot de passe Test1234 sont INVENTÉS.
// [AJOUT] Les fiches de Bunisset (mai et juin) donnent exactement les totaux des
//   maquettes du guide : 333,50 € et 74,30 €.
// [CHANGÉ] bcrypt avec un coût de 12 (et non 10) : c'est la valeur que le guide
//   recommande au chapitre 3.2 (OWASP : au moins 12).
// [ATTENTION] Ce script EFFACE tout avant de recréer : jamais sur de vraies données.
// ===========================================================================
require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");              // pour hacher les mots de passe (chapitre 3)
const TypeFrais = require("./models/typeFrais");
const Visiteur = require("./models/visiteur");
const Fiche = require("./models/fiche");

// Donne une date : le 1er du mois à 9h, décalée de n jours
const jour = (mois, n) => new Date(Date.parse(`${mois}-01T09:00:00Z`) + n * 86400000);

// Fabrique l'historique d'une fiche, de CR jusqu'à son état actuel
const ETATS = ["CR", "CL", "VA", "MP", "RB"];
function historique(mois, etatFinal, visiteurId, comptableId) {
  return ETATS.slice(0, ETATS.indexOf(etatFinal) + 1).map((etat, i) => ({
    etat,
    par: etat === "CR" || etat === "CL" ? visiteurId : comptableId, // le visiteur crée et clôture, le comptable fait le reste
    date: jour(mois, 20 + i * 3),
  }));
}

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);

  // 1. On repart d'une base de test vide (ATTENTION : efface tout, à ne jamais lancer sur de vraies données)
  await Promise.all([TypeFrais.deleteMany({}), Visiteur.deleteMany({}), Fiche.deleteMany({})]);

  // 2. Le barème
  await TypeFrais.insertMany([
    { code: "KM",  libelle: "Frais kilométrique", montant: 0.62, unite: "km" },
    { code: "EF",  libelle: "Forfait étape",      montant: 110,  unite: "étape" },
    { code: "NUI", libelle: "Nuitée",             montant: 80,   unite: "nuitée" },
    { code: "REP", libelle: "Repas",              montant: 25,   unite: "repas" },
  ]);

  // 3. Les 4 comptes (même mot de passe de test pour tous : Test1234)
  const hash = await bcrypt.hash("Test1234", 12);
  const [bunisset, cottet, tusseau, lacombe] = await Visiteur.insertMany([
    { nom: "Bunisset", prenom: "Denis",   email: "denis.bunisset@gsb.fr",  motDePasseHash: hash, role: "visiteur" },
    { nom: "Cottet",   prenom: "Sylvain", email: "sylvain.cottet@gsb.fr",  motDePasseHash: hash, role: "visiteur" },
    { nom: "Tusseau",  prenom: "Louis",   email: "louis.tusseau@gsb.fr",   motDePasseHash: hash, role: "visiteur" },
    { nom: "Lacombe",  prenom: "Sylvie",  email: "sylvie.lacombe@gsb.fr",  motDePasseHash: hash, role: "comptable" },
  ]);

  // 4. Les fiches
  const fiche = (v, mois, etat, lignesForfait, lignesHorsForfait = []) => ({
    visiteur: v._id, mois, etat, lignesForfait, lignesHorsForfait,
    historiqueEtats: historique(mois, etat, v._id, lacombe._id),
  });
  const f = (codeType, quantite) => ({ codeType, quantite });
  const h = (mois, n, libelle, montant) => ({ date: jour(mois, n), libelle, montant });

  await Fiche.insertMany([
    fiche(bunisset, "2026-04", "RB", [f("KM", 300), f("REP", 3)], [h("2026-04", 10, "Parking gare", 18)]),
    fiche(bunisset, "2026-05", "CL", [f("KM", 250), f("REP", 4)], [h("2026-05", 5, "Taxi", 48.5), h("2026-05", 11, "Parking", 30)]),
    fiche(bunisset, "2026-06", "CR", [f("KM", 100)],              [h("2026-06", 2, "Péage A7", 12.3)]),
    fiche(cottet,   "2026-05", "CR", [f("EF", 1)],                [h("2026-05", 8, "Taxi", 50)]),
    fiche(cottet,   "2026-06", "CL", [f("KM", 180), f("NUI", 1)], [h("2026-06", 14, "Train Paris", 47.5)]),
    fiche(tusseau,  "2026-05", "VA", [f("KM", 400), f("NUI", 2), f("REP", 4)], [h("2026-05", 9, "Hôtel client", 95), h("2026-05", 15, "Péage", 22.8)]),
    fiche(tusseau,  "2026-06", "CR", [f("KM", 120)]),
  ]);

  console.log("Jeu de test créé : 4 comptes, 4 types de frais, 7 fiches");
  await mongoose.disconnect();
})().catch((e) => {
  console.log("Erreur :", e.message);
  process.exit(1);
});