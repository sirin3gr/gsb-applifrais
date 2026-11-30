// ===========================================================================
// models/visiteur.js - les utilisateurs (visiteurs ET comptables)
// (GUIDE) Chapitre 1.5 : schéma identique. Une seule collection + un champ `role`
//   (plutôt que deux collections jumelles) : pas de duplication, et un 3e rôle
//   s'ajoute en changeant une seule ligne (l'enum).
// (AJOUT) Les commentaires explicatifs ligne par ligne sont de nous (pédagogie).
// ===========================================================================
const mongoose = require("mongoose");

const visiteurSchema = new mongoose.Schema(
  {
    nom:    { type: String, required: true },
    prenom: { type: String, required: true },
    // lowercase + trim : l'email est mis en minuscules et sans espaces avant d'être enregistré
    email:  { type: String, required: true, unique: true, lowercase: true, trim: true },
    // on garde l'empreinte du mot de passe, JAMAIS le mot de passe lui-même (chapitre 3)
    motDePasseHash: { type: String, required: true },
    // enum : le rôle ne peut valoir que l'une de ces deux valeurs
    role:   { type: String, enum: ["visiteur", "comptable"], default: "visiteur" },
    ville:  { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Visiteur", visiteurSchema);