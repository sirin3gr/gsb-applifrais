# GSB AppliFrais

**Application web de gestion des frais des visiteurs médicaux du laboratoire GSB.** Le visiteur saisit sa fiche de frais du mois et la clôture ; le comptable la contrôle, décide pour chaque dépense, puis la met en paiement jusqu'au remboursement.

Projet réalisé pour le BTS SIO option SLAM. Front React, API Express, base MongoDB Atlas, reçus stockés sur S3 (Backblaze B2).

![Écran de la fiche d'un visiteur](docs/images/11-v-fiche-creee.png)

## Par où commencer ?

| Je suis… | Je lis | Pour… |
|---|---|---|
| **Visiteur** ou je veux voir la saisie | [**Guide du visiteur**](docs/guide-visiteur.md) | créer une fiche, scanner un reçu, la clôturer |
| **Comptable** ou je veux voir le contrôle | [**Guide du comptable**](docs/guide-comptable.md) | valider, refuser, reporter, rembourser |
| **Développeur** ou membre du jury | [**Documentation technique**](docs/documentation-technique.md) | architecture, base, API, sécurité, installation |
| Pressé | [**Démonstration en 5 minutes**](docs/demonstration.md) | tester l'application de bout en bout |
| Je préfère regarder | [**Vidéo de présentation**](docs/video/presentation-gsb-applifrais.mp4) (7 min, sous-titrée) | voir l'application fonctionner |

> 💡 Sur GitHub, un clic ouvre la page dans le même onglet. Pour garder cette page ouverte, **Ctrl + clic** (ou clic molette) ouvre le lien dans un nouvel onglet.

**Essayer en ligne** : https://gsb-applifrais.netlify.app/login (la première ouverture peut prendre une minute : l'hébergement gratuit se réveille). Il n'y a pas d'inscription : utiliser un compte de test (mot de passe `Test1234`) : `denis.bunisset@gsb.fr` (visiteur) ou `sylvie.lacombe@gsb.fr` (comptable).

---

## Le principe en trois images

### 1. Une fiche par visiteur et par mois, qui suit 5 étapes

![Les 5 états d'une fiche : Créée, Clôturée, Validée, Mise en paiement, Remboursée](docs/schemas/cycle-horizontal.png)

Le visiteur s'occupe des deux premières étapes, le comptable des trois suivantes.

### 2. Deux rôles, deux écrans

| Le visiteur saisit | Le comptable contrôle |
|---|---|
| ![Fiche du visiteur](docs/images/11-v-fiche-creee.png) | ![Fiche à contrôler par le comptable](docs/images/22-c-fiche-a-decider.png) |
| Forfaits (km, repas, nuitées), dépenses hors forfait, scan de reçu, clôture. [Voir le guide](docs/guide-visiteur.md) | Pour chaque dépense : valider, refuser (avec motif) ou reporter, puis faire avancer la fiche. [Voir le guide](docs/guide-comptable.md) |

### 3. Trois blocs qui se parlent

![Architecture : navigateur, front React, API Express, MongoDB et stockage des reçus](docs/schemas/apercu-architecture.png)

Le front n'a **aucun pouvoir** : il affiche et il demande. Toutes les décisions (qui a le droit de faire quoi, quelle action est permise) sont prises par l'API. [Détail dans la documentation technique](docs/documentation-technique.md#1-vue-densemble-de-larchitecture).

---

## Fonctionnalités

**Pour le visiteur** : créer sa fiche du mois, saisir ses frais forfaitisés (km, repas, nuitées, étapes) et ses dépenses hors forfait, **scanner un reçu** (la lecture automatique propose le montant et la date, c'est le visiteur qui confirme), clôturer sa fiche.

**Pour le comptable** : valider une fiche, la mettre en paiement puis la marquer remboursée ; décider pour chaque dépense (valider, refuser avec motif, reporter au mois suivant) ; **clôturer d'un coup les fiches en retard** (campagne, uniquement pour les mois passés) ; rechercher par visiteur ; exporter en CSV ; consulter les statistiques.

**Pour tout le monde** : liste avec pagination, filtre par état, recherche par date et tri.

**Règles sur les dépenses hors forfait** : la date doit être dans le mois de la fiche et ne peut pas être dans le futur (contrôlé par l'API, et le champ date du formulaire est limité en conséquence).

## Technologies

React + Vite · Node.js + Express 5 · MongoDB Atlas (Mongoose) · Zod · JWT + bcrypt · helmet, CORS, limitation des connexions · tesseract.js (lecture des reçus) · Backblaze B2 (S3) · tests node:test + supertest · hébergé sur Netlify (front) et Render (API). [Le rôle de chaque brique](docs/documentation-technique.md#2-les-technologies-et-leur-rôle).

## Sécurité en bref

Rôles `visiteur` / `comptable` vérifiés côté serveur, contrôle de propriété (un visiteur ne lit pas la fiche d'un autre), mots de passe hachés, jeton signé valable 8 h, entrées validées, reçus dans un espace privé avec liens signés de 5 minutes. [Détail](docs/documentation-technique.md#9-la-sécurité).

## Lancer le projet en local

1. Copier le modèle de configuration puis le remplir (URI Atlas, secret JWT, clés S3) : `Copy-Item backend\.env.example backend\.env`, et créer `frontend/.env` avec `VITE_API_URL=http://localhost:3000/api/v1`.
2. Installer les dépendances : `npm install` (à la racine), `npm --prefix backend install`, `npm --prefix frontend install`.
3. Remplir la base avec le jeu de test : `npm --prefix backend run seed` (attention : le seed vide les collections de la base indiquée dans `.env`).
4. Tout démarrer : `npm run dev`, puis ouvrir http://localhost:5173.

Le pas à pas détaillé (avec dépannage) est dans [la documentation technique](docs/documentation-technique.md#10-guide-pas-à-pas--installer-et-lancer).

## Tests

Depuis le dossier `backend` : `npm test`. 24 tests, sur une base MongoDB temporaire en mémoire : la vraie base n'est pas touchée. Ils vérifient la connexion et les droits, la vie d'une fiche (total calculé avec le barème), les règles de date, la décision du comptable sur une dépense et la campagne de clôture.

## Structure

```
backend/src : config, models, controllers, routes, middlewares, services, utils
backend/tests : tests automatiques de l'API
frontend/src : main.jsx, services/api.js, components (Login, Layout, Liste, Detail, ScanRecu, Statistiques), utils
docs : guides, documentation technique, démonstration, images, schémas, vidéo
```

## Remarque

Certaines idées (pagination, statistiques, décision par dépense, export CSV, clôture de campagne, tests) viennent du TP de débogage « GSB AppliFrais V2 » de mon professeur, qui m'a autorisée à les reprendre. Je les ai réécrites dans mon application.
