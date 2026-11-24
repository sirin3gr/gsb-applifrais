// ===========================================================================
// config/db.js — la connexion à MongoDB Atlas
// [GUIDE] Chapitre 2.5 : code identique (seuls les commentaires sont de nous).
// ===========================================================================
const mongoose = require("mongoose");

async function connectDB() {
  await mongoose.connect(process.env.MONGODB_URI);   // lit l'URL Atlas dans le .env
  console.log("MongoDB connecté");
}
module.exports = connectDB;
