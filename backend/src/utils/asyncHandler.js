// ===========================================================================
// utils/asyncHandler.js — évite d'écrire try/catch dans chaque contrôleur
// [GUIDE] Chapitre 2.6 : code identique.
// [À SAVOIR] Avec Express 5 (installé ici), une promesse qui échoue est déjà
//   envoyée au gestionnaire d'erreurs automatiquement : ce fichier est donc un
//   peu redondant. On le garde parce que le guide l'utilise et qu'il est inoffensif.
// ===========================================================================
module.exports = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);   // une erreur part vers le gestionnaire central
