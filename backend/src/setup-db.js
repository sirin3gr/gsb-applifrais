// ===========================================================================
// setup-db.js — prépare la base : collections, index et validation JSON
// [AJOUT] Tout ce script est de nous (hors guide). Pourquoi : le guide (1.8) donne
//   seulement la commande `collMod` + `$jsonSchema` sans dire où l'exécuter, et
//   Mongoose ne crée les index qu'en `init()`. Ce script fait les deux d'un coup.
// [GUIDE 1.8] Le validateur $jsonSchema (mois au bon format, etat parmi CR/CL/VA/MP/RB).
// [À SAVOIR] `collMod` exige des droits de structure sur Atlas : le rôle « Read and
//   write to any database » ne suffit pas, il a fallu un rôle admin temporaire.
// Lancement : node src/setup-db.js
// ===========================================================================
require("dotenv").config();                  // lit ton .env
const mongoose = require("mongoose");
const TypeFrais = require("./models/typeFrais");
const Visiteur = require("./models/visiteur");
const Fiche = require("./models/fiche");

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);

  // init() demande à Mongoose de créer chaque collection ET ses index
  // (dont l'index unique visiteur + mois), puis d'attendre que ce soit fini
  for (const modele of [TypeFrais, Visiteur, Fiche]) {
    await modele.init();
  }

  // 2e barrière : la validation DANS MongoDB (voir 1.8 du guide)
  await mongoose.connection.db.command({
    collMod: "fiches",                        // on modifie la collection "fiches"
    validator: {
      $jsonSchema: {                          // la forme imposée à chaque document
        bsonType: "object",
        required: ["visiteur", "mois", "etat"],
        properties: {
          mois: { bsonType: "string", pattern: "^[0-9]{4}-[0-9]{2}$" },
          etat: { enum: ["CR", "CL", "VA", "MP", "RB"] },
        },
      },
    },
    validationLevel: "strict",                // appliquée à toutes les écritures
  });

  console.log("Base prête : collections, index et validation en place");
  await mongoose.disconnect();
})().catch((e) => {
  console.log("Erreur :", e.message);
  process.exit(1);
});