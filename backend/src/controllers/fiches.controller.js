// ===========================================================================
// controllers/fiches.controller.js — la logique métier des fiches de frais
// [GUIDE] Chapitres 4.2 à 4.4 : assertId, lister, lire, creer, ajouterLigne, cloturer.
//   Principe du guide : 3 défenses dans chaque action
//     ① l'id est-il valide ? (400)  ② la fiche existe-t-elle ? (404)
//     ③ est-ce SA fiche ? (403, anti-IDOR)  ④ l'état permet-il l'action ? (409)
//   La sécurité est TOUJOURS décidée côté serveur, jamais par le front.
// [AJOUT] saisirForfait et valider : le guide appelle ces routes (écrans 3 et comptable)
//   mais ne donne pas leur code.
// [CHANGÉ] import du modèle : le guide écrit "fiche.model", ton fichier est fiche.js.
// ===========================================================================
const mongoose = require("mongoose");
const { z } = require("zod");
const Fiche = require("../models/fiche");               // [CHANGÉ] chez toi : fiche.js (le guide écrit fiche.model)
const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/AppError");

// [GUIDE 4.2] Défense ① : l'id a-t-il la bonne forme ? (évite une erreur Mongo moche)
function assertId(id) {
  if (!mongoose.isValidObjectId(id)) throw new AppError("Identifiant invalide", 400);
}

// [GUIDE 4.2] GET /fiches : le visiteur voit SES fiches, le comptable voit toutes
exports.lister = asyncHandler(async (req, res) => {
  const filtre = req.user.role === "comptable" ? {} : { visiteur: req.user.id };
  const fiches = await Fiche.find(filtre).populate("visiteur", "nom prenom").sort({ mois: -1 });
  res.json(fiches);
});

// [GUIDE 4.2] GET /fiches/:id : contrôle de propriété (anti-IDOR)
exports.lire = asyncHandler(async (req, res) => {
  assertId(req.params.id);
  const fiche = await Fiche.findById(req.params.id).populate("visiteur", "nom prenom");
  if (!fiche) throw new AppError("Fiche introuvable", 404);
  if (req.user.role !== "comptable" && String(fiche.visiteur._id) !== req.user.id)
    throw new AppError("Accès refusé", 403);
  res.json(fiche);
});

// [GUIDE 4.4] POST /fiches : le visiteur crée SA fiche du mois
exports.creer = asyncHandler(async (req, res) => {
  const { mois } = z.object({ mois: z.string().regex(/^\d{4}-\d{2}$/) }).parse(req.body);
  const fiche = await Fiche.create({
    visiteur: req.user.id, mois, etat: "CR",
    historiqueEtats: [{ etat: "CR", par: req.user.id }],
  });
  res.status(201).json(fiche);
});

// [GUIDE 4.4] POST /fiches/:id/lignes : ajouter un frais hors forfait
exports.ajouterLigne = asyncHandler(async (req, res) => {
  assertId(req.params.id);
  const ligne = z.object({
    date: z.coerce.date(),
    libelle: z.string().min(1).max(100),
    montant: z.coerce.number().positive(),
    justificatif: z.string().optional(),
  }).parse(req.body);
  const fiche = await Fiche.findById(req.params.id);
  if (!fiche) throw new AppError("Fiche introuvable", 404);
  if (String(fiche.visiteur) !== req.user.id) throw new AppError("Accès refusé", 403);   // ② propriété
  if (fiche.etat !== "CR") throw new AppError("Fiche non modifiable", 409);               // ③ état
  fiche.lignesHorsForfait.push(ligne);
  await fiche.save();
  res.status(201).json(fiche);
});

// [AJOUT] PUT /fiches/:id/forfait : saisir les quantités forfait.
// Pourquoi : l'écran 3 doit enregistrer KM/EF/NUI/REP, et le guide n'en donne pas le code.
// Mêmes défenses que cloturer : id, existence, propriétaire, état CR uniquement.
exports.saisirForfait = asyncHandler(async (req, res) => {
  assertId(req.params.id);
  const { lignesForfait } = z.object({
    lignesForfait: z.array(z.object({
      codeType: z.enum(["KM", "EF", "NUI", "REP"]),
      quantite: z.coerce.number().min(0),
    })),
  }).parse(req.body);
  const fiche = await Fiche.findById(req.params.id);
  if (!fiche) throw new AppError("Fiche introuvable", 404);
  if (String(fiche.visiteur) !== req.user.id) throw new AppError("Accès refusé", 403);
  if (fiche.etat !== "CR") throw new AppError("Fiche non modifiable", 409);
  fiche.lignesForfait = lignesForfait;          // PUT = remplacer ; le total (virtuel) se recalcule seul
  await fiche.save();
  res.json(fiche);
});

// [GUIDE 4.4] PUT /fiches/:id/cloturer : le visiteur clôture (CR → CL)
exports.cloturer = asyncHandler(async (req, res) => {
  assertId(req.params.id);                                          // ① id valide ?
  const fiche = await Fiche.findById(req.params.id);
  if (!fiche) throw new AppError("Fiche introuvable", 404);
  if (String(fiche.visiteur) !== req.user.id)                       // ② est-ce bien SA fiche ?
    throw new AppError("Accès refusé", 403);
  if (fiche.etat !== "CR")                                          // ③ l'état permet-il l'action ?
    throw new AppError("Seule une fiche créée peut être clôturée", 409);
  fiche.etat = "CL";
  fiche.historiqueEtats.push({ etat: "CL", par: req.user.id });     // on historise : qui, quand
  await fiche.save();
  res.json(fiche);
});

// [AJOUT] PUT /fiches/:id/valider : le comptable valide (CL → VA).
// Pourquoi : le guide prévoit la route (réservée au comptable) mais pas le contrôleur.
exports.valider = asyncHandler(async (req, res) => {
  assertId(req.params.id);
  const fiche = await Fiche.findById(req.params.id);
  if (!fiche) throw new AppError("Fiche introuvable", 404);
  // Pas de contrôle de propriété : le comptable valide les fiches DES AUTRES. Sa protection est le RÔLE (dans la route).
  if (fiche.etat !== "CL")
    throw new AppError("Seule une fiche clôturée peut être validée", 409);
  fiche.etat = "VA";
  fiche.historiqueEtats.push({ etat: "VA", par: req.user.id });
  await fiche.save();
  res.json(fiche);
});