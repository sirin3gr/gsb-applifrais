// ===========================================================================
// routes/auth.routes.js - POST /auth/login et GET /auth/me
// (GUIDE) Chapitre 3.8 : les deux routes et le limiteur de tentatives.
// (CHANGÉ) Le limiteur : le guide écrit `max: 5` sans `skipSuccessfulRequests`,
//   alors que son texte (3.4) dit « on ne compte que les échecs ». On ajoute donc
//   `skipSuccessfulRequests: true`. Et ta version d'express-rate-limit (8.x) appelle
//   l'option `limit` au lieu de `max` (même effet).
// ===========================================================================
const router = require("express").Router();
const rateLimit = require("express-rate-limit");
const ctrl = require("../controllers/auth.controller");
const { requireAuth } = require("../middlewares/auth");

// (CHANGÉ) 5 essais RATÉS par tranche de 15 min, puis code 429 (anti brute-force)
const limiteLogin = rateLimit({ windowMs: 15 * 60 * 1000, limit: 5, skipSuccessfulRequests: true });

router.post("/login", limiteLogin, ctrl.login);     // (GUIDE) public, mais ralenti
router.get("/me", requireAuth, ctrl.moi);           // (GUIDE) besoin d'un jeton valide
module.exports = router;
