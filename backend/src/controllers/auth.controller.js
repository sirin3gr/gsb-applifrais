// ===========================================================================
// controllers/auth.controller.js — la connexion (login) et « qui suis-je » (moi)
// [GUIDE] Chapitre 3.7 : logique identique (Zod -> findOne -> bcrypt.compare -> jwt.sign).
// [CHANGÉ] L'import du modèle : le guide écrit "../models/visiteur.model", ton
//   fichier s'appelle visiteur.js, donc "../models/visiteur".
// [CHANGÉ] `exports.login` n'est pas enveloppé dans asyncHandler : le guide ne le
//   fait pas non plus, et Express 5 envoie déjà les erreurs async au gestionnaire.
// ===========================================================================
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { z } = require("zod");
const Visiteur = require("../models/visiteur");        // [CHANGÉ] chemin adapté à notre fichier
const AppError = require("../utils/AppError");

// [GUIDE] Zod impose que email et password soient des CHAÎNES : un { "$gt": "" } est rejeté
const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

exports.login = async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);          // ① valide → bloque l'injection NoSQL
  const v = await Visiteur.findOne({ email });                      // ② cherche par email
  if (!v || !(await bcrypt.compare(password, v.motDePasseHash)))
    throw new AppError("Identifiants invalides", 401);              // ③ même message dans les 2 cas (on ne renseigne pas un attaquant)
  const token = jwt.sign({ sub: v._id, role: v.role },              // ④ jeton signé : id + rôle seulement, jamais le mot de passe
    process.env.JWT_SECRET, { expiresIn: "8h" });
  res.json({ token, visiteur: { id: v._id, nom: v.nom, prenom: v.prenom, role: v.role } });
};

exports.moi = async (req, res) => res.json(req.user);              // qui suis-je ? (jeton → req.user)
