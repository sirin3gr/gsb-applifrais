// ===========================================================================
// controllers/stats.controller.js — total remboursé par type de frais
// [GUIDE] Chapitre 5.2 : le PIPELINE d'agrégation (les 6 étapes ci-dessous), tel quel.
// [AJOUT] Le fichier autour (require, asyncHandler, res.json) est de nous : le guide
//   ne montre que le pipeline, pas le contrôleur ni la route qui l'appellent.
// ===========================================================================
const Fiche = require("../models/fiche");
const asyncHandler = require("../utils/asyncHandler");

// [AJOUT] GET /stats/par-type
exports.parType = asyncHandler(async (req, res) => {
  const data = await Fiche.aggregate([
    { $match:   { etat: { $in: ["VA", "MP", "RB"] } } },     // [GUIDE] ① ne garder que les fiches validées ou au-delà (le WHERE)
    { $unwind: "$lignesForfait" },                            // [GUIDE] ② "déplier" : 1 ligne de forfait → 1 document
    { $lookup: {                                              // [GUIDE] ③ JOINDRE la collection barème
        from: "typesFrais", localField: "lignesForfait.codeType",
        foreignField: "code", as: "type" } },
    { $unwind: "$type" },                                     // [GUIDE] $lookup renvoie un tableau, on le déplie
    { $group: {                                               // [GUIDE] ④ REGROUPER par libellé et sommer (le GROUP BY)
        _id: "$type.libelle",
        total: { $sum: { $multiply: ["$lignesForfait.quantite", "$type.montant"] } } } },
    { $sort: { total: -1 } },                                 // [GUIDE] ⑤ du plus gros au plus petit
  ]);
  res.json(data);
});
