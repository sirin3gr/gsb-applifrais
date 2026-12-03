# GSB AppliFrais

Application de gestion des frais des visiteurs médicaux de GSB : le visiteur saisit sa fiche de frais du mois et la clôture, le comptable la contrôle, la valide puis la met en paiement.

Projet réalisé pour le BTS SIO option SLAM. Front en React, API en Express, base MongoDB Atlas, reçus stockés sur S3 (Backblaze B2).

**Documentation complète** (schémas, fonctionnement, guide pas à pas, démonstration) : [docs/DOCUMENTATION.md](docs/DOCUMENTATION.md), aussi disponible en [PDF](docs/DOCUMENTATION.pdf).

## Fonctionnalités

Pour le visiteur :
- créer sa fiche du mois, saisir ses frais forfaitisés (km, repas, nuitées, étapes) et ses dépenses hors forfait
- scanner un reçu : la lecture (OCR) propose le montant et la date, c'est le visiteur qui confirme
- clôturer sa fiche

Pour le comptable :
- valider une fiche, la mettre en paiement puis la marquer remboursée
- décider pour chaque dépense hors forfait : valider, refuser (avec un motif) ou reporter
- clôturer d'un coup toutes les fiches en retard (campagne de fin de mois, uniquement pour les mois passés)
- rechercher les fiches d'un visiteur par son nom
- exporter la liste en CSV
- consulter la page Statistiques : totaux, graphique sur 12 mois, répartition par type de frais, classement des visiteurs, montant par état

Pour tout le monde : liste des fiches avec pagination, filtre par état, filtre par date et tri.

Règles sur les dépenses hors forfait :
- une dépense doit être datée dans le mois de la fiche
- une dépense ne peut pas être datée dans le futur
- elle est refusée par l'API (message d'erreur clair), et le champ date du formulaire est limité en conséquence

## Lancer le projet

1. Copier le modèle de configuration puis le remplir (URI Atlas, secret JWT, clés S3) :
   `Copy-Item backend\.env.example backend\.env`
2. Installer les dépendances :
   `npm install` (à la racine, pour `concurrently`), `npm --prefix backend install`, `npm --prefix frontend install`
3. Remplir la base avec le jeu de test : `npm --prefix backend run seed`
   (attention : le seed vide les fiches, les visiteurs et les types de frais de la base indiquée dans `.env`, puis il faut se reconnecter)
4. Tout démarrer : `npm run dev`, puis ouvrir http://localhost:5173

Comptes de test (mot de passe `Test1234`) :
- visiteurs : `denis.bunisset@gsb.fr`, `sylvain.cottet@gsb.fr`, `louis.tusseau@gsb.fr`
- comptable : `sylvie.lacombe@gsb.fr`

## Tests

Depuis le dossier `backend` : `npm test`

Les tests utilisent une base MongoDB temporaire en mémoire (mongodb-memory-server), donc la vraie base n'est pas touchée. Ils vérifient la connexion et les droits, la vie d'une fiche (total calculé avec le barème), les règles de date, la décision du comptable sur une dépense et la campagne de clôture.

## Architecture

React (5173) → API Express `/api/v1` (3000) → MongoDB Atlas (données) + bucket S3 privé (reçus)

- Rôles `visiteur` / `comptable` vérifiés côté serveur (`requireRole`), contrôle de propriété pour qu'un visiteur ne lise pas la fiche d'un autre.
- Mots de passe hachés (bcrypt), jeton JWT signé (8 h), limitation des tentatives de connexion.
- Entrées validées avec Zod, en-têtes de sécurité (helmet), CORS en liste blanche.
- Reçus : OCR (tesseract.js), stockage S3 privé, liens signés de 5 minutes.
- Le total d'une fiche n'est pas stocké : il est recalculé par l'API à partir du barème (`config/bareme.js`) et ne compte pas les dépenses refusées.

## Structure

```
backend/src : config, models, controllers, routes, middlewares, services, utils
backend/tests : tests automatiques de l'API
docs : documentation complète (DOCUMENTATION.md et PDF)
frontend/src : main.jsx, services/api.js, components (Login, Layout, Liste, Detail, ScanRecu, Statistiques), utils
```

## Déploiement

Front sur Netlify, API sur Render, base sur MongoDB Atlas. Les secrets (URI, clés) sont dans les variables d'environnement des hébergeurs et dans `backend/.env`, qui n'est pas versionné.

## Remarque

Certaines idées (pagination, statistiques, décision par dépense, export CSV, clôture de campagne, tests) viennent du TP de débogage « GSB AppliFrais V2 » de mon professeur, qui m'a autorisée à les reprendre. Je les ai réécrites dans mon application.
