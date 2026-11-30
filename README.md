# GSB AppliFrais

Gestion des frais des visiteurs médicaux (fiches de frais mensuelles, clôture par le visiteur, validation par le comptable).
React, Express, MongoDB Atlas, stockage S3 (Backblaze B2).

## Lancer

1. Copier le modèle de configuration puis le remplir (URI Atlas, secret JWT, clés S3) :
   `copy backend\.env.example backend\.env`  (PowerShell : `Copy-Item backend\.env.example backend\.env`)
2. Installer les dépendances :
   `npm install` (racine, pour `concurrently`), `npm --prefix backend install`, `npm --prefix frontend install`
3. Créer le jeu de test : `npm --prefix backend run seed`
4. Tout démarrer : `npm run dev` → http://localhost:5173

Comptes de test (mot de passe `Test1234`) :
- visiteur : `denis.bunisset@gsb.fr`, `sylvain.cottet@gsb.fr`, `louis.tusseau@gsb.fr`
- comptable : `sylvie.lacombe@gsb.fr`

## Architecture

React (5173) → API Express `/api/v1` (3000) → MongoDB Atlas (données) + bucket S3 privé (reçus)

- Rôles `visiteur` / `comptable` vérifiés côté serveur (`requireRole`), contrôle de propriété anti-IDOR.
- Mots de passe hachés (bcrypt coût 12), jeton JWT signé (8 h), limitation des tentatives de connexion.
- Entrées validées avec Zod, en-têtes de sécurité (helmet), CORS en liste blanche.
- Reçus : OCR (tesseract.js), stockage S3 privé, liens signés de 5 minutes (RGPD).

## Structure

```
backend/src : config, models, controllers, routes, middlewares, services, utils
frontend/src : main.jsx, services/api.js, components (Login, Layout, Liste, Detail, ScanRecu), utils/format.js
```
