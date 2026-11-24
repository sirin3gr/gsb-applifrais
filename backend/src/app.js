// ===========================================================================
// app.js — l'application Express : middlewares puis routes
// [GUIDE] Chapitre 2.8 : code identique.
// Pourquoi séparer app.js (l'application) et server.js (le démarrage) : on peut
//   tester l'app sans ouvrir de port, et le code est plus clair.
// ORDRE IMPORTANT : sécurité d'abord (helmet, cors), puis lecture du JSON, puis
//   les routes, et le gestionnaire d'erreurs TOUT À LA FIN (sinon il n'attrape rien).
// ===========================================================================
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const app = express();
app.disable("x-powered-by");                           // ne pas annoncer qu'on utilise Express
app.use(helmet());                                     // en-têtes de sécurité
app.use(cors({ origin: process.env.CLIENT_URL }));     // seul le front a le droit d'appeler
app.use(express.json());                               // lire le corps JSON

app.get("/api/health", (req, res) => res.json({ status: "ok" }));   // test « l'API répond-elle ? »
app.use("/api/v1", require("./routes"));               // toute l'API versionnée
app.use(require("./middlewares/errorHandler"));        // dernier maillon

module.exports = app;
