// ===========================================================================
// test-barrieres.js — script jetable qui casse les règles exprès (Livrable 2)
// [AJOUT] Script de nous (hors guide). Le guide demande, dans mongosh ou Atlas,
//   d'insérer un doublon puis un etat "ZZ" et de noter les erreurs. Ici on le fait
//   en Node, en parlant DIRECTEMENT à la collection (sans Mongoose) pour prouver
//   que la base se défend seule : doublon refusé (code 11000), etat inconnu refusé (121).
// Lancement : node src/test-barrieres.js
// ===========================================================================
require("dotenv").config();
const mongoose = require("mongoose");

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);

  // On parle DIRECTEMENT à la collection, sans passer par Mongoose :
  // comme un collègue qui écrirait dans la base à la main. Seule la base peut nous arrêter.
  const fiches = mongoose.connection.db.collection("fiches");
  const idVisiteur = new mongoose.Types.ObjectId(); // un faux visiteur pour le test

  // Test 1 : une fiche normale, doit passer
  await fiches.insertOne({ visiteur: idVisiteur, mois: "2026-05", etat: "CR" });
  console.log("1) Première fiche de mai : acceptée");

  // Test 2 : même visiteur, même mois, l'index unique doit refuser
  try {
    await fiches.insertOne({ visiteur: idVisiteur, mois: "2026-05", etat: "CR" });
    console.log("2) PAS refusé : il y a un problème");
  } catch (e) {
    console.log("2) Doublon refusé. Code :", e.code, "| Message :", e.message);
  }

  // Test 3 : état inconnu "ZZ", le validateur doit refuser
  try {
    await fiches.insertOne({ visiteur: new mongoose.Types.ObjectId(), mois: "2026-06", etat: "ZZ" });
    console.log("3) PAS refusé : il y a un problème");
  } catch (e) {
    console.log("3) État ZZ refusé. Code :", e.code, "| Message :", e.message);
  }

  // Ménage : on supprime la fiche de test pour laisser la base propre
  await fiches.deleteMany({ visiteur: idVisiteur });
  await mongoose.disconnect();
})().catch((e) => {
  console.log("Erreur :", e.message);
  process.exit(1);
});