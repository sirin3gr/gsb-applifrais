// ===========================================================================
// routes/fiches.routes.js - la politique d'accès : qui a le droit de faire quoi
// (GUIDE) Chapitre 4.5 : router.use(requireAuth) + les 6 routes lister, creer, lire,
//   ajouterLigne, cloturer, valider (valider réservé au comptable).
// (AJOUT) La route PUT /:id/forfait : l'écran 3 du guide l'appelle
//   (« saisir les quantités forfait ») mais le guide n'en donne pas la route.
// (GUIDE 7.6-7.7) + (AJOUT) chapitre 7 : routes POST /:id/analyse (envoi d'un reçu) et
//   GET /:id/justificatif (lien signé). Le guide dit « grâce à multer sur la route » sans
//   montrer le code : multer lit le fichier envoyé et le met dans req.file.buffer (en mémoire).
// (AJOUT) PUT /:id/payer et PUT /:id/rembourser : les deux dernières étapes du cycle (VA → MP → RB),
//   réservées au comptable, utilisées par l'écran du comptable.
// (AJOUT) PUT /:id/lignes/:ligneId/decision : valider, refuser ou reporter une dépense hors forfait (comptable).
// (AJOUT) POST /campagne : clôture d'office des fiches en retard (comptable). Placée avant les routes en /:id.
// Pourquoi déclarer les rôles ICI : on voit d'un coup d'œil qui a le droit de quoi.
// ===========================================================================
const router = require("express").Router();
const ctrl = require("../controllers/fiches.controller");
const ocr = require("../controllers/ocr.controller");                // (AJOUT) chapitre 7
const multer = require("multer");                                    // (AJOUT) lit les fichiers envoyés
const { requireAuth, requireRole } = require("../middlewares/auth");

// (AJOUT) multer : fichier gardé en mémoire (pas écrit sur le disque), 5 Mo maximum
//   (sans limite, quelqu'un pourrait saturer le serveur avec un énorme fichier)
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

router.use(requireAuth);                                           // (GUIDE) tout exige un compte

router.post("/campagne",     requireRole("comptable"),  ctrl.cloturerCampagne);  // (AJOUT) réservé au comptable
router.get("/",              ctrl.lister);                                       // (GUIDE)
router.post("/",             requireRole("visiteur"),   ctrl.creer);             // (GUIDE)
router.get("/:id",           ctrl.lire);                                         // (GUIDE)
router.post("/:id/lignes",   requireRole("visiteur"),   ctrl.ajouterLigne);      // (GUIDE)
router.put("/:id/forfait",   requireRole("visiteur"),   ctrl.saisirForfait);     // (AJOUT) utilisé par l'écran 3
router.post("/:id/analyse",  requireRole("visiteur"), upload.single("image"), ocr.analyser);  // (GUIDE 7.6) champ « image »
router.get("/:id/justificatif", ocr.justificatif);                                 // (GUIDE 7.7) visiteur (sa fiche) ou comptable
router.put("/:id/cloturer",  requireRole("visiteur"),   ctrl.cloturer);          // (GUIDE)
router.put("/:id/valider",   requireRole("comptable"),  ctrl.valider);           // (GUIDE) ← réservé au comptable
router.put("/:id/payer",     requireRole("comptable"),  ctrl.payer);             // (AJOUT) VA → MP, réservé au comptable
router.put("/:id/rembourser", requireRole("comptable"), ctrl.rembourser);        // (AJOUT) MP → RB, réservé au comptable
router.put("/:id/lignes/:ligneId/decision", requireRole("comptable"), ctrl.deciderLigne);   // (AJOUT) décision sur une dépense, réservé au comptable
module.exports = router;
