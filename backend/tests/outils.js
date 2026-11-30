// ===========================================================================
// tests/outils.js - outils communs aux tests de l'API
// (AJOUT) Fichier de nous : le guide ne parle pas des tests automatiques. Il vient du TP Debug,
//   où chaque correction avait son test. Ici on teste notre propre API.
// Principe : une base MongoDB EN MEMOIRE (mongodb-memory-server) : les tests ne touchent jamais à Atlas.
//   Et supertest appelle l'application Express directement, sans ouvrir de port (voir app.js / server.js).
// ===========================================================================
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "secret-de-test";       // secret bidon : seulement pour les tests

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const request = require("supertest");
const { MongoMemoryServer } = require("mongodb-memory-server");

const app = require("../src/app");
const Visiteur = require("../src/models/visiteur");
const Fiche = require("../src/models/fiche");

let mongo;

// Démarre la base en mémoire, puis s'y connecte
async function demarrerBase() {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri("gsb_test"));
}

// Coupe la connexion et éteint la base en mémoire
async function arreterBase() {
  await mongoose.disconnect();
  await mongo.stop();
}

// Vide la base puis recrée 3 comptes : deux visiteurs et une comptable. Mot de passe de tous : Test1234
async function reinitialiser() {
  await Promise.all([Visiteur.deleteMany({}), Fiche.deleteMany({})]);
  await Fiche.init();                              // attend que l'index unique (visiteur + mois) soit créé
  const hash = await bcrypt.hash("Test1234", 4);   // coût faible (4) : les tests restent rapides
  const [denis, sylvain, sylvie] = await Visiteur.create([
    { nom: "Bunisset", prenom: "Denis",   email: "denis@test.fr",   motDePasseHash: hash, role: "visiteur" },
    { nom: "Cottet",   prenom: "Sylvain", email: "sylvain@test.fr", motDePasseHash: hash, role: "visiteur" },
    { nom: "Lacombe",  prenom: "Sylvie",  email: "sylvie@test.fr",  motDePasseHash: hash, role: "comptable" },
  ]);
  return { denis, sylvain, sylvie };
}

// Se connecte avec un email et renvoie le jeton
async function connecter(email) {
  const res = await request(app).post("/api/v1/auth/login").send({ email, password: "Test1234" });
  return res.body.token;
}

// Raccourci : un appel à l'API, avec le jeton si on en donne un.   api("get", "/fiches", token)
function api(methode, chemin, token) {
  const req = request(app)[methode](`/api/v1${chemin}`);
  return token ? req.set("Authorization", `Bearer ${token}`) : req;
}

module.exports = { api, connecter, demarrerBase, arreterBase, reinitialiser, Fiche };
