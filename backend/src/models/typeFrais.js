// ===========================================================================
// models/typeFrais.js — le barème (les tarifs) stocké EN BASE
// [GUIDE] Chapitre 1.4 : schéma du barème (code, libelle, montant, unite, actif, dateDebut).
// Pourquoi en base et pas en dur : si le prix du km change, on modifie une ligne
//   au lieu de modifier, retester et redéployer le code (donnée de référence).
// [AJOUT] Les commentaires explicatifs ligne par ligne sont de nous (pédagogie).
// [AJOUT] Le 3e argument de mongoose.model force le nom de collection "typesFrais" :
//   sans lui Mongoose l'appellerait "typefrais" et le $lookup du chapitre 5
//   (from: "typesFrais") ne trouverait rien.
// ===========================================================================
const mongoose = require("mongoose");

// Un "schéma" décrit la forme d'un document : quels champs, de quel type, avec quelles règles
const typeFraisSchema = new mongoose.Schema(
  {
    code:      { type: String, required: true, unique: true }, // "KM", "EF", "NUI", "REP"
    libelle:   { type: String, required: true },               // ex. "Repas midi"
    montant:   { type: Number, required: true, min: 0 },       // prix en € par unité
    unite:     { type: String },                               // ex. "km", "repas"
    actif:     { type: Boolean, default: true },               // tarif en vigueur ou ancien
    dateDebut: { type: Date, default: Date.now },              // depuis quand il s'applique
  },
  { timestamps: true } // ajoute tout seul createdAt et updatedAt
);

// Le 3e argument impose le nom de la collection ("typesFrais"),
// sinon Mongoose l'appellerait "typefrais".
module.exports = mongoose.model("TypeFrais", typeFraisSchema, "typesFrais");