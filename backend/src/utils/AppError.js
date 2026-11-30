// ===========================================================================
// utils/AppError.js - une erreur qui porte son code HTTP
// (GUIDE) Chapitre 2.6 : code identique.
// Usage : throw new AppError("Fiche introuvable", 404)
// ===========================================================================
class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;      // le code HTTP voyage avec le message
  }
}
module.exports = AppError;
