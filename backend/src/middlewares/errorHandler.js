// ===========================================================================
// middlewares/errorHandler.js — le gestionnaire d'erreurs central
// [GUIDE] Chapitre 2.7 : code identique.
// Un seul endroit traduit toutes les erreurs en JSON propre :
//   Zod -> 400 · doublon Mongo (11000) -> 409 · AppError -> son code · le reste -> 500
// Il doit être branché EN DERNIER dans app.js, sinon il n'attrape rien.
// ===========================================================================
const { ZodError } = require("zod");

module.exports = (err, req, res, next) => {
  if (err instanceof ZodError)                       // données invalides
    return res.status(400).json({
      error: "Données invalides",
      champs: err.issues.map((e) => ({ champ: e.path.join("."), message: e.message })),
    });
  if (err.code === 11000)                            // index unique violé (doublon)
    return res.status(409).json({ error: "Doublon : une fiche existe déjà pour ce mois" });
  res.status(err.statusCode || 500).json({ error: err.message || "Erreur serveur" });
};
