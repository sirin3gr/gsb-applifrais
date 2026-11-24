// ===========================================================================
// middlewares/auth.js — le videur : « es-tu connecté ? » et « as-tu le droit ? »
//
// [GUIDE] Chapitre 3.6 : requireAuth (code identique).
// [AJOUT] requireRole : le guide l'utilise dans les routes (chapitre 4.4) mais
//   n'en donne pas le code. 403 car on est connecté mais avec le mauvais rôle
//   (à ne pas confondre avec 401 = pas connecté).
// [AJOUT] module.exports exporte les deux fonctions pour les routes.
// ===========================================================================
const jwt = require("jsonwebtoken");
const AppError = require("../utils/AppError");

// [GUIDE 3.6] Vérifie le jeton : "es-tu connecté ?"
function requireAuth(req, res, next) {
  const token = (req.headers.authorization || "").replace("Bearer ", "");
  if (!token) return next(new AppError("Authentification requise", 401));
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);   // recalcule la signature avec le secret
    req.user = { id: payload.sub, role: payload.role };          // on "sait" qui appelle
    next();
  } catch {
    next(new AppError("Jeton invalide ou expiré", 401));
  }
}

// [AJOUT] Vérifie le rôle : "as-tu le droit ?" (403 si connecté mais mauvais rôle)
function requireRole(role) {
  return (req, res, next) =>
    req.user.role === role ? next() : next(new AppError("Droits insuffisants", 403));
}

module.exports = { requireAuth, requireRole };
