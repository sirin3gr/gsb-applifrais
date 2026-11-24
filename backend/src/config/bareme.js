// ===========================================================================
// config/bareme.js — les tarifs par code (KM, EF, NUI, REP)
//
// Légende des commentaires dans tout le projet :
//   [GUIDE]  = vient du guide PDF (avec le chapitre)
//   [AJOUT]  = ajouté par Claude, le guide ne le donne pas (avec la raison)
//   [CHANGÉ] = modifié par rapport au guide (avec la raison)
//
// [AJOUT] Tout ce fichier est reconstruit par Claude. Le guide (1.6) fait
//   seulement `require("../config/bareme")` et appelle `bareme.montant(code)`,
//   mais n'en donne pas le contenu. Les prix viennent des valeurs du front
//   dans le guide : KM 0,62 / EF 110 / NUI 80 / REP 25.
// [À SAVOIR] La vraie source des tarifs est la collection `typesFrais`
//   (chapitre 1.4) ; ce fichier sert seulement au calcul du `total`.
// ===========================================================================
const MONTANTS = { KM: 0.62, EF: 110, NUI: 80, REP: 25 };

module.exports = {
  // donne le prix d'un code : montant("KM") renvoie 0.62
  montant(code) {
    return MONTANTS[code];
  },
};
