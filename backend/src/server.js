// ===========================================================================
// server.js — le démarrage : connexion à la base PUIS écoute du port
// [GUIDE] Chapitre 2.8 : code identique.
// « Pas de base, pas d'API » : on ne démarre le serveur qu'une fois Mongo connecté.
// ===========================================================================
require("dotenv").config();                            // charge le .env AVANT tout le reste
const app = require("./app");
const connectDB = require("./config/db");

connectDB().then(() =>
  app.listen(process.env.PORT || 3000, () => console.log("API prête"))
);
