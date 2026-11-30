// ===========================================================================
// routes/index.js - le point d'entrée de toutes les routes /api/v1
// (GUIDE) Chapitre 3.8 : « ces routes se montent sous /api/v1/auth dans routes/index.js »,
//   et l'arborescence cite « routes/ : index + auth + fiches + stats ».
// (AJOUT) Le code de ce fichier est de nous : le guide ne le montre pas. Il a été
//   complété au fil des chapitres : d'abord vide (chapitre 2, pour que app.js démarre),
//   puis /auth (chapitre 3), /fiches (chapitre 4), /stats (chapitre 5).
// ===========================================================================
const router = require("express").Router();

router.use("/auth", require("./auth.routes"));       // /api/v1/auth/...
router.use("/fiches", require("./fiches.routes"));   // /api/v1/fiches/...
router.use("/stats", require("./stats.routes"));     // /api/v1/stats/...

module.exports = router;
