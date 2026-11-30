// controllers/ocr.controller.js - lire un reçu (OCR) et le revoir (lien signé)
// GUIDE Chapitre 7.6 (analyser) et 7.7 (justificatif) : logique identique.
//   Principe « l'humain décide » : /analyse PROPOSE un frais sans rien enregistrer ;
//   c'est le visiteur qui confirme ensuite via POST /fiches/:id/lignes (chapitre 4).
// (CHANGÉ) Import du modèle : "../models/fiche" (le guide écrit fiche.model).
// AJOUT Vérification que le fichier est bien une image (400 sinon) : le guide ne la
//   fait pas, mais sans elle on enverrait n'importe quel fichier à S3 et à Tesseract.
// AJOUT assertId : un id mal formé donnerait une erreur Mongo moche au lieu d'un 400 propre
//   (même défense que dans fiches.controller.js).
const mongoose = require("mongoose");
const Tesseract = require("tesseract.js");
const Fiche = require("../models/fiche");
const { televerser, lienTemporaire } = require("../services/stockage");
const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/AppError");

// (AJOUT) défense ① : l'id a-t-il la bonne forme ?
function assertId(id) {
  if (!mongoose.isValidObjectId(id)) throw new AppError("Identifiant invalide", 400);
}

// (GUIDE 7.6) Le montant d'un ticket = le plus gros « xx,xx » trouvé dans le texte
function extraireMontant(t) {
  const m = t.match(/\d+[.,]\d{2}/g);
  return m ? Math.max(...m.map((s) => parseFloat(s.replace(",", ".")))) : null;
}

// (AJOUT) La date du reçu : le guide (7.2) dit qu'on lit « le montant et la date », mais ne donne le code que
//   du montant. On cherche un motif jj/mm/aaaa (ou avec . ou -) et on le renvoie au format aaaa-mm-jj,
//   que le champ date du front comprend. Si rien n'est trouvé : null (l'utilisateur la saisira).
function extraireDate(t) {
  const m = t.match(/(\d{2})[\/.-](\d{2})[\/.-](\d{4})/);
  if (!m || Number(m[2]) < 1 || Number(m[2]) > 12) return null;
  return `${m[3]}-${m[2]}-${m[1]}`;
}

// (GUIDE 7.6) POST /fiches/:id/analyse - stocke la photo sur S3, PROPOSE un frais (n'enregistre rien)
exports.analyser = asyncHandler(async (req, res) => {
  assertId(req.params.id);                                                        // (AJOUT)
  if (!req.file) throw new AppError("Aucune image reçue", 400);                   // multer a rempli req.file
  if (!req.file.mimetype.startsWith("image/"))                                    // (AJOUT)
    throw new AppError("Le fichier doit être une image", 400);
  const fiche = await Fiche.findById(req.params.id);
  if (!fiche || String(fiche.visiteur) !== req.user.id) throw new AppError("Accès refusé", 403);
  const cle = await televerser(req.file.buffer, req.file.mimetype);               // 1. sur S3
  const { data } = await Tesseract.recognize(req.file.buffer, "fra");             // 2. OCR (1er appel lent : modèle ~15 Mo)
  res.json({ proposition: { montant: extraireMontant(data.text),                 // 3. proposer
    date: extraireDate(data.text),                                                // (AJOUT) date lue sur le reçu
    justificatif: cle }, confiance: Math.round(data.confidence) });
});

// (GUIDE 7.7) GET /fiches/:id/justificatif?cle=... → { url } (lien S3 temporaire)
exports.justificatif = asyncHandler(async (req, res) => {
  assertId(req.params.id);                                                        // (AJOUT)
  const fiche = await Fiche.findById(req.params.id);
  if (!fiche) throw new AppError("Fiche introuvable", 404);
  const aLeDroit = String(fiche.visiteur) === req.user.id || req.user.role === "comptable";
  if (!aLeDroit) throw new AppError("Accès refusé", 403);
  // la clé demandée doit être SUR cette fiche : impossible de deviner le reçu d'un autre (anti-IDOR)
  if (!fiche.lignesHorsForfait.some((l) => l.justificatif === req.query.cle))
    throw new AppError("Justificatif introuvable", 404);
  res.json({ url: await lienTemporaire(req.query.cle) });
});
