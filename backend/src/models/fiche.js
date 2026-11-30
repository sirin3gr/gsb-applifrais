// ===========================================================================
// models/fiche.js - le cœur : la fiche de frais avec ses lignes EMBARQUÉES
// (GUIDE) Chapitre 1.6 + 1.7 : les 3 sous-schémas, le schéma de la fiche, les 2 index
//   et le champ virtuel `total` (calculé à chaque lecture, jamais stocké).
// (AJOUT) Les commentaires explicatifs ligne par ligne sont de nous (pédagogie).
// (AJOUT) La dernière ligne `module.exports = mongoose.model("Fiche", ...)` :
//   le guide ne la montre pas dans son extrait, mais sans elle les autres
//   fichiers ne peuvent pas faire require("../models/fiche").
// ===========================================================================
const mongoose = require("mongoose");
const bareme = require("../config/bareme"); // "../" = on remonte d'un dossier, puis config/bareme.js

// --- Petits schémas pour les éléments qui seront DANS la fiche ---

// Une ligne de frais forfaitisé : un code + une quantité (ex. KM, 100)
const ligneForfaitSchema = new mongoose.Schema(
  {
    codeType: { type: String, enum: ["KM", "EF", "NUI", "REP"], required: true },
    quantite: { type: Number, required: true, min: 0 },
  },
  { _id: false } // pas d'identifiant propre : on ne cible jamais une ligne forfait seule
);

// Une ligne hors forfait : on GARDE son _id car on peut vouloir en supprimer une précise
const ligneHorsForfaitSchema = new mongoose.Schema({
  date:         { type: Date,   required: true },
  libelle:      { type: String, required: true, maxlength: 100 },
  montant:      { type: Number, required: true, min: 0 },
  justificatif: { type: String }, // clé du reçu dans S3 (chapitre 7)
  // (AJOUT) décision du comptable sur CETTE dépense : en attente (par défaut), validée ou refusée.
  //   Les anciennes lignes, créées sans ce champ, sont lues comme « en attente ».
  statut:       { type: String, enum: ["EN_ATTENTE", "VALIDEE", "REFUSEE"], default: "EN_ATTENTE" },
  motifRefus:   { type: String, maxlength: 200 }, // (AJOUT) obligatoire quand le comptable refuse
});

// Un événement de l'historique : "tel état, par telle personne, à telle date"
const evenementSchema = new mongoose.Schema(
  {
    etat: { type: String, enum: ["CR", "CL", "VA", "MP", "RB"], required: true },
    par:  { type: mongoose.Schema.Types.ObjectId, ref: "Visiteur" }, // lien vers qui l'a fait
    date: { type: Date, default: Date.now },
  },
  { _id: false }
);

// --- La fiche elle-même ---
const ficheSchema = new mongoose.Schema(
  {
    // Référence vers le visiteur (on stocke son _id, comme une clé étrangère)
    visiteur: { type: mongoose.Schema.Types.ObjectId, ref: "Visiteur", required: true },
    // Le mois doit ressembler à "2026-05" (4 chiffres, un tiret, 2 chiffres)
    mois: { type: String, required: true, match: /^\d{4}-\d{2}$/ },
    // CR=Créée, CL=Clôturée, VA=Validée, MP=Mise en paiement, RB=Remboursée
    etat: { type: String, enum: ["CR", "CL", "VA", "MP", "RB"], default: "CR" },

    // Les crochets veulent dire "un tableau de" : les lignes sont EMBARQUÉES dans la fiche
    lignesForfait:     [ligneForfaitSchema],
    lignesHorsForfait: [ligneHorsForfaitSchema],
    historiqueEtats:   [evenementSchema],

    schemaVersion: { type: Number, default: 1 }, // pour savoir de quelle version est une vieille fiche
  },
  // toJSON virtuals : le "total" (calculé) apparaîtra dans les réponses de l'API
  { timestamps: true, toJSON: { virtuals: true } }
);

// --- Les index ---
// Règle métier : un visiteur a AU PLUS UNE fiche par mois (MongoDB refuse le doublon)
ficheSchema.index({ visiteur: 1, mois: 1 }, { unique: true });
// Performance : retrouver vite les fiches d'un état donné (ex. toutes les clôturées)
ficheSchema.index({ etat: 1 });

// --- Le total, calculé à chaque lecture, jamais stocké ---
ficheSchema.virtual("total").get(function () {
  // forfait : pour chaque ligne, quantité x prix du code, puis on additionne
  const forfait = (this.lignesForfait || []).reduce(
    (somme, l) => somme + l.quantite * bareme.montant(l.codeType),
    0
  );
  // hors forfait : on additionne les montants (AJOUT : sauf les dépenses refusées, qui ne sont pas remboursées)
  const hors = (this.lignesHorsForfait || [])
    .filter((l) => l.statut !== "REFUSEE")
    .reduce((somme, l) => somme + l.montant, 0);
  // on arrondit à 2 décimales
  return Math.round((forfait + hors) * 100) / 100;
});

// (AJOUT) cette ligne exporte le modèle (voir l'en-tête du fichier)
module.exports = mongoose.model("Fiche", ficheSchema);