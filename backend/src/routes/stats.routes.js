// ===========================================================================
// routes/stats.routes.js - GET /stats/par-type, réservé au comptable
// (GUIDE) Chapitre 5.2 : on appelle `GET /api/v1/stats/par-type` avec un jeton comptable.
// (AJOUT) Le fichier de routes est de nous : le guide cite la route dans son résultat
//   mais ne montre pas ce code. `requireRole("comptable")` : un visiteur reçoit un 403.
// ===========================================================================
const router = require("express").Router();
const ctrl = require("../controllers/stats.controller");
const { requireAuth, requireRole } = require("../middlewares/auth");

router.use(requireAuth);
router.get("/par-type", requireRole("comptable"), ctrl.parType);   // les stats sont réservées au comptable
module.exports = router;
