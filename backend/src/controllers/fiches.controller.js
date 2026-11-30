// controllers/fiches.controller.js - la logique métier des fiches de frais
// (GUIDE) Chapitres 4.2 à 4.4 : assertId, lister, lire, creer, ajouterLigne, cloturer.
//   Principe du guide : 3 défenses dans chaque action
// l'id est-il valide ? (400)  
// la fiche existe-t-elle ? (404)
// est-ce SA fiche ? (403, anti-IDOR)  
// l'état permet-il l'action ? (409)
//  La sécurité est TOUJOURS décidée côté serveur, jamais par le front.
// (AJOUT) ajouterLigne contrôle aussi la date de la dépense : dans le mois de la fiche, et jamais dans le futur.
// AJOUT saisirForfait et valider : le guide appelle ces routes (écrans 3 et comptable) mais ne donne pas leur code.
// (AJOUT) payer et rembourser : le comptable met la fiche en paiement (VA → MP) puis la rembourse (MP → RB).
//   Le guide décrit ce cycle (chapitre 4) mais ne donne pas ces deux actions ; l'écran du comptable en a besoin.
// (AJOUT) lire() remplit aussi le nom de la personne dans l'historique (populate), pour afficher « qui a fait quoi ».
// (AJOUT) cloturerCampagne : le comptable clôture d'un coup les fiches en retard (mois passés, encore en saisie).
// (AJOUT) deciderLigne : le comptable valide, refuse (avec motif) ou reporte UNE dépense hors forfait d'une fiche clôturée.
//   Règle apprise pendant le TP Debug : on fait TOUTES les vérifications avant de modifier quoi que ce soit.
// CHANGÉ import du modèle : le guide écrit "fiche.model", ton fichier est fiche.js.
const mongoose = require("mongoose");
const { z } = require("zod");
const Fiche = require("../models/fiche");               
const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/AppError");

// (GUIDE 4.2) Défense ① : l'id a-t-il la bonne forme ? (évite une erreur Mongo moche)
function assertId(id) {
  if (!mongoose.isValidObjectId(id)) throw new AppError("Identifiant invalide", 400);
}

// (GUIDE 4.2) GET /fiches : le visiteur voit SES fiches, le comptable voit toutes
exports.lister = asyncHandler(async (req, res) => {
  const filtre = req.user.role === "comptable" ? {} : { visiteur: req.user.id };
  const fiches = await Fiche.find(filtre).populate("visiteur", "nom prenom").sort({ mois: -1 });
  res.json(fiches);
});

// (GUIDE 4.2) GET /fiches/:id : contrôle de propriété (anti-IDOR)
exports.lire = asyncHandler(async (req, res) => {
  assertId(req.params.id);
  const fiche = await Fiche.findById(req.params.id)
    .populate("visiteur", "nom prenom")
    .populate("historiqueEtats.par", "nom prenom");   // (AJOUT) « par » n'est qu'un id : on le remplace par le nom pour l'écran « Historique »
  if (!fiche) throw new AppError("Fiche introuvable", 404);
  if (req.user.role !== "comptable" && String(fiche.visiteur._id) !== req.user.id)
    throw new AppError("Accès refusé", 403);
  res.json(fiche);
});

// (GUIDE 4.4) POST /fiches : le visiteur crée SA fiche du mois
exports.creer = asyncHandler(async (req, res) => {
  const { mois } = z.object({ mois: z.string().regex(/^\d{4}-\d{2}$/) }).parse(req.body);
  const fiche = await Fiche.create({
    visiteur: req.user.id, mois, etat: "CR",
    historiqueEtats: [{ etat: "CR", par: req.user.id }],
  });
  res.status(201).json(fiche);
});

// (GUIDE 4.4) POST /fiches/:id/lignes : ajouter un frais hors forfait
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
  // (AJOUT) ④ la date : une dépense appartient au mois de sa fiche et ne peut pas être datée dans le futur.
  //   toISOString() donne « aaaa-mm-jjT... » : les 7 premiers caractères sont le mois, les 10 premiers le jour.
  //   « fr-CA » écrit la date du jour sous la forme aaaa-mm-jj, et on la prend à l'heure de la France.
  const jour = ligne.date.toISOString().slice(0, 10);
  const aujourdhui = new Date().toLocaleDateString("fr-CA", { timeZone: "Europe/Paris" });
  if (jour.slice(0, 7) !== fiche.mois)
    throw new AppError(`La date doit être dans le mois de la fiche (${fiche.mois.slice(5)}-${fiche.mois.slice(0, 4)})`, 400);
  if (jour > aujourdhui) throw new AppError("Une dépense ne peut pas être datée dans le futur", 400);
  fiche.lignesHorsForfait.push(ligne);
  await fiche.save();
  res.status(201).json(fiche);
});

// AJOUT : PUT /fiches/:id/forfait : saisir les quantités forfait.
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

// (GUIDE 4.4) PUT /fiches/:id/cloturer : le visiteur clôture (CR → CL)
exports.cloturer = asyncHandler(async (req, res) => {
  assertId(req.params.id);                                          // id valide ?
  const fiche = await Fiche.findById(req.params.id);
  if (!fiche) throw new AppError("Fiche introuvable", 404);
  if (String(fiche.visiteur) !== req.user.id)                       // est-ce bien SA fiche ?
    throw new AppError("Accès refusé", 403);
  if (fiche.etat !== "CR")                                          // l'état permet-il l'action ?
    throw new AppError("Seule une fiche créée peut être clôturée", 409);
  fiche.etat = "CL";
  fiche.historiqueEtats.push({ etat: "CL", par: req.user.id });     // on historise : qui, quand
  await fiche.save();
  res.json(fiche);
});

// AJOUT PUT /fiches/:id/valider : le comptable valide (CL → VA).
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

// (AJOUT) PUT /fiches/:id/payer : le comptable met la fiche en paiement (VA → MP).
// Pourquoi : le cycle du guide (CR → CL → VA → MP → RB) a besoin de ces deux dernières étapes.
// Mêmes défenses que valider : id (400), existence (404), état (409). Le RÔLE est contrôlé dans la route.
exports.payer = asyncHandler(async (req, res) => {
  assertId(req.params.id);
  const fiche = await Fiche.findById(req.params.id);
  if (!fiche) throw new AppError("Fiche introuvable", 404);
  if (fiche.etat !== "VA")
    throw new AppError("Seule une fiche validée peut être mise en paiement", 409);
  fiche.etat = "MP";
  fiche.historiqueEtats.push({ etat: "MP", par: req.user.id });   // on historise : qui, quand
  await fiche.save();
  res.json(fiche);
});

// (AJOUT) PUT /fiches/:id/rembourser : le comptable marque la fiche remboursée (MP → RB).
exports.rembourser = asyncHandler(async (req, res) => {
  assertId(req.params.id);
  const fiche = await Fiche.findById(req.params.id);
  if (!fiche) throw new AppError("Fiche introuvable", 404);
  if (fiche.etat !== "MP")
    throw new AppError("Seule une fiche en paiement peut être remboursée", 409);
  fiche.etat = "RB";
  fiche.historiqueEtats.push({ etat: "RB", par: req.user.id });
  await fiche.save();
  res.json(fiche);
});

// (AJOUT) POST /fiches/campagne : début de campagne de validation. Le comptable clôture d'office les fiches
//   que les visiteurs ont laissées en saisie (CR) pour un mois PASSÉ.
//   Règle apprise pendant le TP Debug : la fiche du mois en cours n'est jamais touchée, son visiteur
//   est peut-être encore en train de la remplir.
//   « aaaa-mm » se compare comme du texte : $lt veut dire « plus ancien que ».
//   On passe par save() fiche par fiche (et non updateMany) pour garder l'historique à jour.
exports.cloturerCampagne = asyncHandler(async (req, res) => {
  const maintenant = new Date();
  const moisCourant = `${maintenant.getFullYear()}-${String(maintenant.getMonth() + 1).padStart(2, "0")}`;
  const enRetard = await Fiche.find({ etat: "CR", mois: { $lt: moisCourant } });
  for (const fiche of enRetard) {
    fiche.etat = "CL";
    fiche.historiqueEtats.push({ etat: "CL", par: req.user.id });
    await fiche.save();
  }
  res.json({ cloturees: enRetard.length });
});

// (AJOUT) « 2026-05 » devient « 2026-06 » : le mois suivant, au format de la base.
//   new Date(année, mois, 1) : ici « mois » vaut 5 pour mai (de 1 à 12), alors que JavaScript compte de 0 à 11 :
//   on tombe donc sur JUIN, le mois d'après.
function moisSuivant(mois) {
  const [annee, numero] = mois.split("-").map(Number);
  const d = new Date(annee, numero, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

// (AJOUT) PUT /fiches/:id/lignes/:ligneId/decision : le comptable décide pour UNE dépense.
//   valider  : la dépense est acceptée.
//   refuser  : elle n'est pas remboursée (le total la retire) ; un motif est obligatoire.
//   reporter : elle passe sur la fiche du mois suivant du même visiteur (créée si elle n'existe pas).
// Défenses : id (400), motif (400), fiche (404), état CL uniquement (409), ligne (404). Le RÔLE est contrôlé dans la route.
exports.deciderLigne = asyncHandler(async (req, res) => {
  assertId(req.params.id);
  assertId(req.params.ligneId);
  const { decision, motif } = z.object({
    decision: z.enum(["valider", "refuser", "reporter"]),
    motif: z.string().trim().max(200).optional(),
  }).parse(req.body);
  if (decision === "refuser" && !motif) throw new AppError("Un motif est obligatoire pour refuser une dépense", 400);

  const fiche = await Fiche.findById(req.params.id);
  if (!fiche) throw new AppError("Fiche introuvable", 404);
  if (fiche.etat !== "CL") throw new AppError("Seule une fiche clôturée peut être contrôlée", 409);
  const ligne = fiche.lignesHorsForfait.id(req.params.ligneId);
  if (!ligne) throw new AppError("Dépense introuvable", 404);

  if (decision === "valider") {
    ligne.statut = "VALIDEE";
    ligne.motifRefus = undefined;
  } else if (decision === "refuser") {
    ligne.statut = "REFUSEE";
    ligne.motifRefus = motif;
  } else {
    if (ligne.statut === "REFUSEE") throw new AppError("Une dépense refusée ne peut pas être reportée", 409);
    // 1) on vérifie la fiche d'arrivée AVANT de toucher à la fiche de départ
    const mois = moisSuivant(fiche.mois);
    let suivante = await Fiche.findOne({ visiteur: fiche.visiteur, mois });
    if (suivante && suivante.etat !== "CR")
      throw new AppError(`La fiche de ${mois} est déjà clôturée : report impossible`, 409);
    if (!suivante)
      suivante = new Fiche({ visiteur: fiche.visiteur, mois, etat: "CR", historiqueEtats: [{ etat: "CR", par: req.user.id }] });
    // 2) on enregistre d'abord l'arrivée, puis on retire du départ : au pire la dépense est en double, jamais perdue
    suivante.lignesHorsForfait.push({ date: ligne.date, libelle: ligne.libelle, montant: ligne.montant, justificatif: ligne.justificatif });
    await suivante.save();
    fiche.lignesHorsForfait = fiche.lignesHorsForfait.filter((l) => String(l._id) !== String(ligne._id));   // on garde toutes les dépenses SAUF celle-ci
  }
  await fiche.save();
  res.json(fiche);
});
