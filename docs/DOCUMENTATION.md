# GSB AppliFrais : documentation complète

Cette documentation explique **à quoi sert l'application, comment elle est construite, comment elle fonctionne et comment la prendre en main pas à pas**. Elle est écrite pour être comprise sans connaître le code : les schémas s'affichent directement sur GitHub.

## Sommaire

1. [L'application en deux minutes](#1-lapplication-en-deux-minutes)
2. [Vue d'ensemble de l'architecture](#2-vue-densemble-de-larchitecture)
3. [Les technologies et leur rôle](#3-les-technologies-et-leur-rôle)
4. [Le cycle de vie d'une fiche](#4-le-cycle-de-vie-dune-fiche)
5. [La base de données](#5-la-base-de-données)
6. [L'API : les routes et la façon dont elle se défend](#6-lapi--les-routes-et-la-façon-dont-elle-se-défend)
7. [Les parcours en détail (schémas de séquence)](#7-les-parcours-en-détail)
8. [Le front : pages et composants](#8-le-front--pages-et-composants)
9. [Les règles métier](#9-les-règles-métier)
10. [La sécurité](#10-la-sécurité)
11. [Guide pas à pas : installer et lancer](#11-guide-pas-à-pas--installer-et-lancer)
12. [Guide pas à pas : démonstration complète](#12-guide-pas-à-pas--démonstration-complète)
13. [Les tests automatiques](#13-les-tests-automatiques)
14. [Le déploiement](#14-le-déploiement)
15. [Où trouver quoi dans le code](#15-où-trouver-quoi-dans-le-code)
16. [Limites connues et pistes d'amélioration](#16-limites-connues-et-pistes-damélioration)
17. [Dépannage](#17-dépannage)
18. [Glossaire](#18-glossaire)

---

## 1. L'application en deux minutes

**GSB** est un laboratoire pharmaceutique. Ses **visiteurs médicaux** se déplacent chez des médecins et avancent des frais : kilomètres, repas, nuits d'hôtel, péages, taxis… À la fin de chaque mois, ils doivent faire rembourser ces frais. **AppliFrais** remplace la fiche papier par une application web.

Le principe : **une fiche de frais par visiteur et par mois**. Elle suit un parcours simple : le visiteur la remplit et la clôture, puis le comptable la contrôle, la valide, la met en paiement et la marque remboursée.

### Les deux rôles

| | Visiteur | Comptable |
|---|---|---|
| Voit | uniquement **ses** fiches | **toutes** les fiches |
| Crée une fiche du mois | oui | non |
| Saisit les frais (forfait et hors forfait) | oui, tant que la fiche est « Créée » | non |
| Scanne un reçu (lecture automatique) | oui | non |
| Clôture sa fiche | oui | non |
| Décide pour chaque dépense (valider, refuser, reporter) | non | oui |
| Valide, met en paiement, rembourse | non | oui |
| Clôture d'un coup les fiches en retard | non | oui |
| Recherche par nom de visiteur | non | oui |
| Exporte la liste en CSV | oui | oui |
| Page Statistiques | oui (ses chiffres) | oui (tous les chiffres) |

### Les deux types de frais

- **Frais forfaitisés** : des quantités multipliées par un tarif fixe (le barème).

| Code | Frais | Tarif |
|---|---|---|
| KM | Frais kilométrique | 0,62 € par km |
| REP | Repas | 25 € par repas |
| NUI | Nuitée | 80 € par nuit |
| EF | Forfait étape | 110 € par étape |

- **Frais hors forfait** : des dépenses libres, avec une date, un libellé, un montant et éventuellement un reçu (péage, taxi, parking…). Le comptable décide pour chacune.

---

## 2. Vue d'ensemble de l'architecture

L'application est découpée en trois blocs qui se parlent par Internet : un **front** (ce que l'utilisateur voit), une **API** (le cerveau, qui applique les règles) et des **services de stockage** (la base de données et les reçus).

```mermaid
flowchart TB
    U(["Utilisateur : visiteur ou comptable"])

    subgraph FRONT["FRONT : React + Vite (Netlify, port 5173 en local)"]
        direction LR
        PAGES["Pages : connexion, liste,<br/>détail d'une fiche, statistiques"]
        APIJS["services/api.js<br/>colle le jeton à chaque appel"]
        PAGES --> APIJS
    end

    subgraph API["API : Node.js + Express 5 (Render, port 3000 en local)"]
        direction LR
        SEC["Sécurité<br/>helmet, CORS,<br/>limite de connexions"]
        AUTH["requireAuth :<br/>jeton valide ?<br/>requireRole :<br/>bon rôle ?"]
        VALID["Zod :<br/>données<br/>valides ?"]
        CTRL["Contrôleurs :<br/>règles métier<br/>(fiches, auth,<br/>stats, OCR)"]
        SEC --> AUTH --> VALID --> CTRL
    end

    DB[("MongoDB Atlas<br/>visiteurs, fiches, typesFrais")]
    S3[("Backblaze B2 (S3)<br/>reçus, bucket privé")]

    U -->|"navigateur"| FRONT
    FRONT -->|"HTTPS + JSON<br/>Authorization : Bearer jeton"| API
    CTRL -->|"Mongoose"| DB
    CTRL -->|"dépôt du reçu<br/>lien signé de 5 min"| S3
```

**À retenir** : le front n'a aucun pouvoir. Il affiche et il demande. **Toutes les décisions (qui a le droit, quelle action est permise) sont prises par l'API**, car le front peut toujours être contourné.

---

## 3. Les technologies et leur rôle

| Brique | Technologie | Pourquoi / à quoi ça sert |
|---|---|---|
| Interface | **React** + **Vite** + React Router | Pages dynamiques sans rechargement ; Vite lance et construit le projet vite |
| Serveur | **Node.js** + **Express 5** | Reçoit les demandes du front et applique les règles |
| Base de données | **MongoDB Atlas** + **Mongoose** | Stocke les fiches ; Mongoose décrit la forme des données |
| Validation | **Zod** | Refuse toute donnée qui n'a pas la bonne forme (et bloque l'injection NoSQL) |
| Authentification | **JWT** (jsonwebtoken) + **bcryptjs** | Jeton signé valable 8 h ; mots de passe jamais stockés en clair |
| Sécurité HTTP | **helmet**, **cors**, **express-rate-limit** | En-têtes de sécurité, seul le front peut appeler l'API, anti-force brute |
| Lecture des reçus | **tesseract.js** (OCR, français) | Propose le montant et la date lus sur la photo |
| Envoi de fichiers | **multer** | Reçoit la photo (5 Mo maximum, en mémoire) |
| Stockage des reçus | **Backblaze B2** via l'API **S3** (`@aws-sdk/client-s3`) | Les photos ne vont pas dans la base, mais dans un bucket privé |
| Tests | **node:test** + **supertest** + **mongodb-memory-server** | Teste l'API avec une base temporaire, sans toucher aux vraies données |
| Hébergement | **Netlify** (front), **Render** (API) | Application accessible en ligne |

---

## 4. Le cycle de vie d'une fiche

Une fiche passe par **5 états**, toujours dans le même ordre. L'API refuse de sauter une étape (erreur 409).

```mermaid
stateDiagram-v2
    direction TB
    [*] --> CR : le visiteur crée la fiche
    CR : Créée (CR)
    CL : Clôturée (CL)
    VA : Validée (VA)
    MP : Mise en paiement (MP)
    RB : Remboursée (RB)

    CR --> CL : le visiteur clôture,<br/>ou campagne du comptable (mois passés)
    CL --> VA : le comptable valide
    VA --> MP : le comptable met en paiement
    MP --> RB : le comptable marque remboursée
    RB --> [*]
```

| État | Qui fait avancer | Route de l'API | Condition pour que ça marche |
|---|---|---|---|
| Création → **CR** | visiteur | `POST /fiches` | une seule fiche par visiteur et par mois |
| CR → **CL** | visiteur | `PUT /fiches/:id/cloturer` | c'est sa fiche, elle est en CR |
| CR → **CL** (en retard) | comptable | `POST /fiches/campagne` | uniquement les fiches de mois **passés** |
| CL → **VA** | comptable | `PUT /fiches/:id/valider` | la fiche est en CL |
| VA → **MP** | comptable | `PUT /fiches/:id/payer` | la fiche est en VA |
| MP → **RB** | comptable | `PUT /fiches/:id/rembourser` | la fiche est en MP |

Chaque changement d'état est **historisé** : qui l'a fait, à quelle date. Cet historique est visible dans l'écran de détail de la fiche.

**Ce qui est modifiable selon l'état :**

- **CR** : le visiteur peut saisir les forfaits, ajouter des dépenses et scanner des reçus.
- **CL** : plus rien n'est modifiable par le visiteur. Le comptable peut décider pour chaque dépense (valider, refuser, reporter).
- **VA, MP, RB** : fiche figée, seule la progression vers l'étape suivante reste possible.

---

## 5. La base de données

MongoDB stocke des **documents** (proches du JSON) dans trois collections. Une fiche contient directement ses lignes (elles sont **embarquées**) : on lit toute une fiche en une seule requête, sans jointure.

```mermaid
erDiagram
    VISITEUR ||--o{ FICHE : "possède"
    FICHE ||--o{ LIGNE_FORFAIT : "contient"
    FICHE ||--o{ LIGNE_HORS_FORFAIT : "contient"
    FICHE ||--|{ EVENEMENT_ETAT : "historise"
    TYPE_FRAIS ||--o{ LIGNE_FORFAIT : "donne le tarif"

    VISITEUR {
        ObjectId _id PK
        string nom
        string prenom
        string email "unique, en minuscules"
        string motDePasseHash "bcrypt, jamais le mot de passe"
        string role "visiteur ou comptable"
        string ville
    }
    FICHE {
        ObjectId _id PK
        ObjectId visiteur FK
        string mois "format aaaa-mm"
        string etat "CR, CL, VA, MP ou RB"
        number total "calculé, jamais stocké"
    }
    LIGNE_FORFAIT {
        string codeType "KM, EF, NUI ou REP"
        number quantite
    }
    LIGNE_HORS_FORFAIT {
        ObjectId _id PK
        date date
        string libelle
        number montant
        string justificatif "clé du reçu dans S3"
        string statut "EN_ATTENTE, VALIDEE ou REFUSEE"
        string motifRefus "obligatoire si refusée"
    }
    EVENEMENT_ETAT {
        string etat
        ObjectId par FK
        date date
    }
    TYPE_FRAIS {
        string code PK
        string libelle
        number montant
        string unite
        boolean actif
    }
```

**Trois points importants à savoir expliquer :**

1. **Une fiche par visiteur et par mois** : c'est la base elle-même qui l'impose grâce à un index unique sur `(visiteur, mois)`. Un doublon est refusé (erreur 409).
2. **Le total n'est jamais stocké.** C'est un champ « virtuel » recalculé à chaque lecture : il ne peut donc jamais être faux ou périmé.
3. **Le mot de passe n'est jamais stocké**, seulement son empreinte bcrypt.

### Comment le total est calculé

```
total = Σ (quantité × tarif du code)  +  Σ (montants des dépenses NON refusées)
```

Exemple, fiche de mai 2026 de Denis Bunisset (jeu de test) : 250 km, 4 repas, un taxi à 48,50 € et un parking à 30 €.

| Ligne | Calcul | Montant |
|---|---|---|
| Kilomètres | 250 × 0,62 | 155,00 € |
| Repas | 4 × 25 | 100,00 € |
| Taxi | | 48,50 € |
| Parking | | 30,00 € |
| **Total** | | **333,50 €** |

Si le comptable **refuse** le taxi, il n'est plus compté : le total passe à 285,00 €.

---

## 6. L'API : les routes et la façon dont elle se défend

Toutes les routes sont sous `/api/v1` (sauf `/api/health`, qui répond simplement « ok » pour savoir si l'API est réveillée).

### Les routes

| Méthode | Route | Qui | Rôle |
|---|---|---|---|
| POST | `/auth/login` | public (limité) | Se connecter, reçoit un jeton |
| GET | `/auth/me` | connecté | Savoir qui je suis |
| GET | `/fiches` | connecté | Lister (visiteur : les siennes, comptable : toutes) |
| POST | `/fiches` | visiteur | Créer sa fiche du mois |
| GET | `/fiches/:id` | connecté (propriétaire ou comptable) | Lire une fiche avec son historique |
| PUT | `/fiches/:id/forfait` | visiteur | Enregistrer les quantités de forfait |
| POST | `/fiches/:id/lignes` | visiteur | Ajouter une dépense hors forfait |
| POST | `/fiches/:id/analyse` | visiteur | Envoyer la photo d'un reçu, reçoit une **proposition** (rien n'est enregistré) |
| GET | `/fiches/:id/justificatif?cle=…` | propriétaire ou comptable | Obtenir un lien temporaire vers un reçu |
| PUT | `/fiches/:id/cloturer` | visiteur | CR → CL |
| PUT | `/fiches/:id/valider` | comptable | CL → VA |
| PUT | `/fiches/:id/payer` | comptable | VA → MP |
| PUT | `/fiches/:id/rembourser` | comptable | MP → RB |
| PUT | `/fiches/:id/lignes/:ligneId/decision` | comptable | Valider, refuser (avec motif) ou reporter une dépense |
| POST | `/fiches/campagne` | comptable | Clôturer d'office les fiches en retard |
| GET | `/stats/par-type` | comptable | Total remboursé par type de frais |

### Les « défenses » : ce que l'API vérifie avant toute action

Chaque demande traverse le même parcours de contrôle. Dès qu'un contrôle échoue, l'API s'arrête et renvoie un code d'erreur clair.

```mermaid
flowchart TB
    A(["Demande reçue"]) --> B("1. Jeton valide ?")
    B --> C("2. Bon rôle pour cette route ?")
    C --> D("3. Données valides ? (Zod)")
    D --> E("4. Identifiant bien formé ?")
    E --> F("5. La fiche existe ?")
    F --> G("6. C'est bien sa fiche ?")
    G --> H("7. État et dates permis ?")
    H --> OK(["Action enregistrée"])

    B -.->|non| X1["401 non connecté"]
    C -.->|non| X2["403 droits insuffisants"]
    D -.->|non| X3["400 données invalides"]
    E -.->|non| X4["400 identifiant invalide"]
    F -.->|non| X5["404 introuvable"]
    G -.->|non| X6["403 accès refusé"]
    H -.->|non| X7["409 ou 400 action impossible"]
```

### Les codes de réponse

| Code | Signification | Exemple dans l'application |
|---|---|---|
| 200 / 201 | Réussi / créé | Fiche clôturée, fiche créée |
| 400 | Demande incorrecte | Date hors du mois de la fiche, refus sans motif |
| 401 | Pas connecté | Jeton absent, invalide ou expiré ; mauvais mot de passe |
| 403 | Connecté mais pas le droit | Un visiteur qui essaie de valider, ou de lire la fiche d'un autre |
| 404 | Introuvable | Fiche ou dépense inexistante |
| 409 | Conflit avec l'état | Clôturer une fiche déjà clôturée, doublon de fiche pour un mois |
| 429 | Trop de tentatives | Plus de 5 connexions ratées en 15 minutes |
| 500 | Erreur du serveur | Problème imprévu (message générique) |

Un **gestionnaire d'erreurs central** (`middlewares/errorHandler.js`) traduit toutes les erreurs en JSON propre : le front affiche ainsi un message lisible plutôt qu'une page cassée.

---

## 7. Les parcours en détail

### 7.1 La connexion

```mermaid
sequenceDiagram
    participant U as Utilisateur
    participant F as Front React
    participant A as API Express
    participant DB as MongoDB

    U->>F: saisit email et mot de passe
    F->>A: POST /auth/login
    A->>A: Zod vérifie que ce sont bien des chaînes de texte
    A->>DB: cherche le visiteur par son email
    DB-->>A: le visiteur et l'empreinte de son mot de passe
    A->>A: bcrypt compare le mot de passe à l'empreinte
    alt identifiants corrects
        A-->>F: jeton signé (8 h) + nom et rôle
        F->>F: range le jeton dans le navigateur (localStorage)
        F-->>U: affiche la liste des fiches
    else identifiants faux
        A-->>F: 401 Identifiants invalides (même message dans tous les cas)
        F-->>U: affiche l'erreur
    end
```

Ensuite, **chaque appel** du front ajoute l'en-tête `Authorization: Bearer <jeton>`. Si l'API répond 401 alors qu'un jeton était envoyé, la session a expiré : le front déconnecte et renvoie à la page de connexion.

### 7.2 Saisir une dépense avec un reçu (le principe « l'humain décide »)

Le scan de reçu **propose** des valeurs, il n'enregistre rien. C'est toujours le visiteur qui vérifie, corrige et confirme.

```mermaid
sequenceDiagram
    participant V as Visiteur
    participant F as Front React
    participant A as API Express
    participant S3 as Backblaze B2 (S3)
    participant DB as MongoDB

    V->>F: choisit la photo d'un reçu
    F->>A: POST /fiches/:id/analyse (image)
    A->>A: vérifie que c'est bien une image (5 Mo maximum)
    A->>S3: dépose la photo sous un nom aléatoire
    A->>A: OCR : lit le montant et la date sur la photo
    A-->>F: proposition : montant, date, clé du reçu, indice de confiance
    F-->>V: formulaire pré-rempli, à vérifier
    V->>F: corrige si besoin, ajoute le libellé, confirme
    F->>A: POST /fiches/:id/lignes
    A->>A: contrôles : sa fiche, état Créée, date dans le mois, pas dans le futur
    A->>DB: enregistre la dépense
    A-->>F: la fiche à jour avec son nouveau total
    F-->>V: affiche la ligne et le total recalculé
```

### 7.3 La décision du comptable sur une dépense

Possible uniquement sur une fiche **clôturée**. Trois choix pour chaque dépense hors forfait :

```mermaid
flowchart TD
    L["Dépense hors forfait<br/>d'une fiche clôturée"] --> D{"Décision du comptable"}
    D -- Valider --> V["Statut VALIDEE<br/>comptée dans le total"]
    D -- Refuser --> M{"Motif saisi ?"}
    M -- non --> E["400<br/>un motif est obligatoire"]
    M -- oui --> R["Statut REFUSEE + motif<br/>retirée du total<br/>visible par le visiteur"]
    D -- Reporter --> S{"Fiche du mois suivant<br/>du même visiteur ?"}
    S -- "n'existe pas" --> C["Création de la fiche<br/>du mois suivant (Créée)"]
    S -- "existe, état Créée" --> T["La dépense est ajoutée<br/>à cette fiche"]
    S -- "existe, déjà clôturée" --> X["409<br/>report impossible,<br/>la dépense reste en place"]
    C --> T
    T --> U["La dépense est retirée<br/>de la fiche d'origine"]
```

Une dépense **refusée** ne peut plus être reportée. Lors d'un report, l'API enregistre d'abord la fiche d'arrivée puis retire la dépense du départ : au pire elle apparaît en double, **jamais elle ne disparaît**.

---

## 8. Le front : pages et composants

Le front est une application React d'une seule page. Le menu à gauche reste fixe, seul le centre change.

```mermaid
flowchart TD
    MAIN["main.jsx<br/>routeur + garde « Privee »"]
    MAIN --> LOGIN["/login<br/>Login.jsx"]
    MAIN --> GARDE{"Garde Privee<br/>jeton présent ?"}
    GARDE -- non --> LOGIN
    GARDE -- oui --> LAYOUT["Layout.jsx<br/>menu à gauche + profil + déconnexion"]
    LAYOUT --> LISTE["/<br/>Liste.jsx<br/>Mes fiches ou Toutes les fiches"]
    LAYOUT --> NOUV["/nouvelle<br/>NouvelleFiche.jsx<br/>(visiteur)"]
    LAYOUT --> STATS["/statistiques<br/>Statistiques.jsx"]
    LAYOUT --> DETAIL["/fiches/:id<br/>Detail.jsx"]
    DETAIL --> SCAN["ScanRecu.jsx<br/>scan d'un reçu"]
    MAIN --> NF["autre adresse<br/>page 404"]

    API["services/api.js<br/>tous les appels à l'API<br/>+ jeton + gestion des erreurs"]
    FMT["utils/format.js<br/>euros, dates, bornes de date"]
    CSV["utils/csv.js<br/>export CSV"]
    LISTE -.-> API
    DETAIL -.-> API
    STATS -.-> API
    LISTE -.-> FMT
    LISTE -.-> CSV
```

### Ce que fait chaque page

| Page | Adresse | Contenu |
|---|---|---|
| **Connexion** | `/login` | Email et mot de passe |
| **Mes fiches / Toutes les fiches** | `/` | Tableau paginé (6 par page) avec badge d'état coloré, filtre par état, filtre par date, choix du tri (mois ou total), export CSV. Le **comptable** voit en plus trois compteurs (à valider, en paiement, remboursées), la recherche par nom de visiteur, les boutons d'action (valider, mettre en paiement, marquer remboursée) et le bloc « Campagne de validation » |
| **Nouvelle fiche** | `/nouvelle` | Choix du mois et de l'année (visiteur). Pas de mois dans le futur proposé. À la création, la fiche s'ouvre |
| **Détail d'une fiche** | `/fiches/:id` | Frise des 5 étapes, total en grand, trois cartes : frais forfaitisés, frais hors forfait (avec reçus, décisions du comptable) et historique des états |
| **Scanner un reçu** | dans le détail | Photo à gauche, proposition à vérifier à droite, pastille verte (lecture fiable) ou orange (à vérifier) |
| **Statistiques** | `/statistiques` | Compteurs, montants par mois sur 12 mois (graphique en barres) et nombre de fiches avec montant par état, pour tous. Le **comptable** voit en plus le total remboursé par type de frais forfaitaire et le classement des 5 visiteurs de l'année |

Le choix de ce qu'on affiche (boutons, formulaires) dépend du rôle **et** de l'état de la fiche, mais ce n'est qu'un confort : **la vraie protection reste dans l'API**.

---

## 9. Les règles métier

| # | Règle | Où elle est appliquée |
|---|---|---|
| 1 | Une seule fiche par visiteur et par mois | Base de données (index unique) |
| 2 | Le visiteur ne voit et ne modifie que ses fiches | API (contrôle de propriété) |
| 3 | Le visiteur ne modifie sa fiche que si elle est « Créée » | API (erreur 409 sinon) |
| 4 | Les états avancent dans l'ordre CR → CL → VA → MP → RB | API (une action par transition) |
| 5 | Une dépense doit être **datée dans le mois de la fiche** | API (400) et champ date limité dans le formulaire |
| 6 | Une dépense **ne peut pas être datée dans le futur** | API (400, à l'heure de Paris) et champ date limité |
| 7 | Le comptable décide par dépense : valider, refuser (motif obligatoire), reporter | API, uniquement sur une fiche clôturée |
| 8 | Une dépense refusée n'est pas comptée dans le total | Calcul du total |
| 9 | Reporter : la dépense passe sur la fiche du mois suivant (créée si besoin) ; impossible si cette fiche est déjà clôturée | API |
| 10 | La campagne clôture les fiches « Créées » des **mois passés**, jamais celle du mois en cours | API |
| 11 | Le total est recalculé par l'API à partir du barème, jamais stocké | Modèle Mongoose |
| 12 | Le reçu n'est lisible que par le propriétaire de la fiche et le comptable, via un lien valable 5 minutes | API + stockage privé |

---

## 10. La sécurité

| Risque | Protection mise en place |
|---|---|
| Mot de passe volé dans la base | Stocké sous forme d'empreinte **bcrypt**, jamais en clair |
| Deviner un mot de passe par essais répétés | **5 échecs maximum par 15 minutes** sur la connexion, puis erreur 429 |
| Faux utilisateur | Jeton **JWT signé** avec un secret du serveur, valable 8 heures, vérifié à chaque appel |
| Un visiteur lit la fiche d'un autre | Contrôle de propriété à chaque lecture et modification (anti-IDOR) |
| Un visiteur utilise une fonction de comptable | Contrôle du rôle sur chaque route (erreur 403) |
| Injection NoSQL dans la connexion | **Zod** impose que l'email et le mot de passe soient des textes |
| Données mal formées | **Zod** valide toutes les entrées ; un identifiant mal formé donne une erreur 400 propre |
| Attaques web courantes | **helmet** pose des en-têtes de sécurité ; l'API n'annonce pas qu'elle utilise Express |
| Un autre site appelle l'API | **CORS** en liste blanche : seul le front est autorisé |
| Fichier piégé à la place d'une photo | Type « image » obligatoire, 5 Mo maximum, fichier jamais écrit sur le disque |
| Reçu consulté par n'importe qui | Bucket **privé** ; lien **signé** valable 5 minutes ; la clé demandée doit appartenir à la fiche |
| Secrets publiés par erreur | Clés et mots de passe uniquement dans les variables d'environnement (`.env` non versionné) |

---

## 11. Guide pas à pas : installer et lancer

### Ce qu'il faut avoir avant de commencer

- **Node.js** (une version récente) et **Git**
- Une base **MongoDB Atlas** gratuite (l'adresse de connexion, appelée URI)
- Pour le scan de reçu : un bucket **Backblaze B2** (compatible S3). Sans lui, tout fonctionne sauf le scan.

### Étape 1 : récupérer le projet

```powershell
git clone https://github.com/sirin3gr/gsb-applifrais.git
cd gsb-applifrais
```

### Étape 2 : configurer l'API

Copier le modèle de configuration, puis le remplir :

```powershell
Copy-Item backend\.env.example backend\.env
```

Ouvrir `backend\.env` et remplir :

| Variable | À mettre |
|---|---|
| `MONGODB_URI` | l'adresse de connexion Atlas |
| `JWT_SECRET` | une longue phrase secrète au hasard |
| `PORT` | `3000` (déjà rempli) |
| `CLIENT_URL` | `http://localhost:5173` (déjà rempli) |
| `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_KEY`, `S3_SECRET` | les informations du bucket Backblaze (seulement pour le scan de reçu) |

### Étape 3 : configurer le front

Créer le fichier `frontend\.env` avec **une seule ligne** : l'adresse de l'API.

```
VITE_API_URL=http://localhost:3000/api/v1
```

> Ce fichier n'est pas versionné (comme tous les `.env`), il faut donc le créer sur chaque nouvelle machine.

### Étape 4 : installer les dépendances

```powershell
npm install
npm --prefix backend install
npm --prefix frontend install
```

Le premier `npm install` (à la racine) installe seulement l'outil qui permet de lancer l'API et le front en même temps.

### Étape 5 : remplir la base avec le jeu de test

```powershell
npm --prefix backend run seed
```

> ⚠️ **Attention** : cette commande **efface** les fiches, les visiteurs et les types de frais de la base indiquée dans `.env`, puis la remplit avec des données de démonstration. À n'utiliser que sur une base de test.

Elle crée 4 comptes, les 4 types de frais et 7 fiches dans différents états (voir le tableau ci-dessous).

### Étape 6 : tout démarrer

```powershell
npm run dev
```

Cette commande lance l'API (port 3000) et le front (port 5173). Ouvrir ensuite **http://localhost:5173** dans le navigateur.

### Les comptes de test

Le mot de passe est **`Test1234`** pour tous.

| Rôle | Nom | Email |
|---|---|---|
| Visiteur | Denis Bunisset | `denis.bunisset@gsb.fr` |
| Visiteur | Sylvain Cottet | `sylvain.cottet@gsb.fr` |
| Visiteur | Louis Tusseau | `louis.tusseau@gsb.fr` |
| Comptable | Sylvie Lacombe | `sylvie.lacombe@gsb.fr` |

### Les fiches du jeu de test

| Visiteur | Mois | État | Contenu |
|---|---|---|---|
| Bunisset | 04/2026 | Remboursée | 300 km, 3 repas, parking 18 € |
| Bunisset | 05/2026 | Clôturée | 250 km, 4 repas, taxi 48,50 €, parking 30 € (total 333,50 €) |
| Bunisset | 06/2026 | Créée | 100 km, péage 12,30 € (total 74,30 €) |
| Cottet | 05/2026 | Créée | 1 étape, taxi 50 € |
| Cottet | 06/2026 | Clôturée | 180 km, 1 nuitée, train 47,50 € |
| Tusseau | 05/2026 | Validée | 400 km, 2 nuitées, 4 repas, hôtel 95 €, péage 22,80 € |
| Tusseau | 06/2026 | Créée | 120 km |

---

## 12. Guide pas à pas : démonstration complète

Ce scénario raconte le parcours d'une fiche du début à la fin. **L'ordre compte** : il est choisi pour que tout fonctionne sans surprise.

### Partie A : le visiteur remplit sa fiche (Denis Bunisset)

1. Ouvrir l'application et se connecter avec `denis.bunisset@gsb.fr` / `Test1234`.
2. Observer la liste **Mes fiches** : trois fiches (04, 05 et 06/2026), avec leur état en badge coloré.
3. Cliquer sur la fiche **06-2026** (état « Créée »). On voit la frise des étapes, le total (74,30 €) et les trois cartes.
4. Dans **Frais forfaitisés**, saisir par exemple `2` repas, puis **Enregistrer**. Le total passe à 124,30 € : il est recalculé par l'API.
5. Dans **Frais hors forfait**, ajouter une dépense : libellé « Taxi », montant `20`, date au 15/06/2026. La ligne apparaît et le total monte à 144,30 €.
6. **Tester une règle** : essayer d'ajouter une dépense datée en juillet. Le champ date ne l'autorise pas, et l'API la refuserait aussi (400).
7. *(Optionnel, si le bucket S3 est configuré)* Cliquer sur **Scanner un reçu**, choisir une photo : l'application propose un montant et une date. Vérifier, compléter le libellé, confirmer.
8. **Ne pas clôturer tout de suite** : on le fera à la partie C.

### Partie B : le comptable contrôle (Sylvie Lacombe)

1. Se déconnecter, puis se connecter avec `sylvie.lacombe@gsb.fr` / `Test1234`.
2. La page **Toutes les fiches** montre les trois compteurs en haut (à valider, en paiement, remboursées) et les fiches de tous les visiteurs. Essayer la recherche par nom (« bunisset ») et le tri.
3. Ouvrir la fiche **05-2026 de Bunisset** (état « Clôturée »). Pour chaque dépense hors forfait, trois boutons apparaissent :
    - **Refuser** le taxi : saisir un motif (obligatoire), confirmer. Le montant est barré, le total baisse.
    - **Reporter** le parking : il disparaît de la fiche de mai et passe sur la fiche de juin de Denis.
4. Toujours sur la fiche, cliquer sur **Valider** (la fiche passe en « Validée »).
5. Utiliser ensuite **Mettre en paiement**, puis **Marquer remboursée** (ces boutons existent dans la fiche et dans la liste). La frise avance et l'**historique** de la fiche indique qui a fait chaque étape et quand.

### Partie C : retour au visiteur

1. Se reconnecter en tant que Denis. Sa fiche de juin contient maintenant le **parking reporté**.
2. Ouvrir la fiche 06-2026 et cliquer sur **Clôturer la fiche**. Elle devient « Clôturée » et n'est plus modifiable.
3. Sur la fiche de mai, le taxi apparaît **refusé avec son motif**.

> Si on clôturait la fiche de juin **avant** le report, le report serait refusé (409) : on ne peut pas ajouter une dépense sur une fiche déjà clôturée. C'est volontaire.

### Partie D : la campagne de fin de mois (comptable)

1. Connecté en comptable, repérer le bloc **Campagne de validation** et cliquer sur **Lancer la campagne**.
2. Confirmer avec **Clôturer les fiches en retard**. Toutes les fiches encore « Créées » d'un **mois passé** sont clôturées d'un coup. Un message indique combien. La fiche du mois en cours n'est jamais touchée.
3. Relancer la campagne : « Aucune fiche en retard », rien ne change.

### Partie E : statistiques et export

1. Cliquer sur **Statistiques** dans le menu : compteurs, graphique des 12 derniers mois, total remboursé par type de frais, classement des visiteurs et fiches par état.
2. Retourner sur la liste et cliquer sur **Exporter en CSV** : le fichier contient les fiches affichées (filtre et tri compris) et s'ouvre dans Excel.

### Remettre la démonstration à zéro

Les actions ci-dessus modifient la base. Pour repartir d'un état propre :

```powershell
npm --prefix backend run seed
```

Puis se déconnecter et se reconnecter.

---

## 13. Les tests automatiques

```powershell
cd backend
npm test
```

Les tests utilisent une **base MongoDB temporaire en mémoire** : la vraie base n'est jamais touchée. Ils appellent l'API comme le ferait le front (avec supertest) et vérifient ses réponses. **24 tests** couvrent :

| Groupe | Ce qui est vérifié |
|---|---|
| Connexion et droits (5) | mauvais mot de passe refusé, le hash n'est jamais renvoyé, injection NoSQL rejetée, jeton exigé, séparation des rôles |
| Vie d'une fiche (9) | une fiche par mois, total calculé avec le barème, dépense ajoutée au total, règles de date (hors mois, futur), accès d'un autre visiteur refusé, fiche non modifiable une fois clôturée, progression jusqu'au remboursement |
| Décision sur une dépense (7) | droits, décision inconnue ou refus sans motif, dépense refusée retirée du total, validation, fiche non clôturée, report sur le mois suivant (créé au besoin), report refusé si la fiche d'arrivée est clôturée |
| Campagne (3) | réservée au comptable, ne clôture que les mois passés, relancer ne change rien |

---

## 14. Le déploiement

```mermaid
flowchart LR
    GH[("GitHub<br/>sirin3gr/gsb-applifrais")]
    NET["Netlify<br/>le front (site statique)"]
    REN["Render<br/>l'API Node.js"]
    ATL[("MongoDB Atlas")]
    B2[("Backblaze B2")]

    GH -- "push sur main :<br/>déploiement automatique" --> NET
    GH -- "push sur main :<br/>déploiement automatique" --> REN
    NET -- "appels HTTPS" --> REN
    REN --> ATL
    REN --> B2
```

- Le **front** est construit par Netlify à chaque envoi sur `main`. Le fichier `frontend/public/_redirects` fait que toutes les adresses de l'application renvoient vers la page unique (sinon recharger `/fiches/…` donnerait une erreur 404).
- L'**API** tourne sur Render. Les secrets (URI Atlas, secret JWT, clés S3, `CLIENT_URL`) sont saisis dans les **variables d'environnement** de l'hébergeur, jamais dans le code.
- Sur l'offre gratuite, **Render met l'API en veille** après un moment d'inactivité : la première connexion peut prendre environ une minute. Avant une démonstration, ouvrir l'adresse `/api/health` de l'API pour la réveiller.
- Chaque nouvel envoi sur `main` consomme des crédits Netlify : éviter les déploiements de dernière minute.

---

## 15. Où trouver quoi dans le code

```
gsb-applifrais/
├── package.json              lance l'API et le front en même temps (npm run dev)
├── README.md                 présentation courte et lancement
├── docs/
│   ├── DOCUMENTATION.md      ce document
│   └── DOCUMENTATION.pdf     la même documentation, prête à imprimer
├── backend/
│   ├── .env.example          modèle de configuration (à copier en .env)
│   ├── src/
│   │   ├── server.js         démarre le serveur (connexion base + port)
│   │   ├── app.js            assemble l'application (sécurité, routes, erreurs)
│   │   ├── seed.js           remplit la base avec le jeu de test
│   │   ├── config/           bareme.js (tarifs), db.js (connexion), s3.js (stockage)
│   │   ├── models/           visiteur.js, fiche.js, typeFrais.js (forme des données)
│   │   ├── routes/           qui a le droit de faire quoi (auth, fiches, stats)
│   │   ├── controllers/      la logique métier (auth, fiches, ocr, stats)
│   │   ├── middlewares/      auth.js (jeton et rôle), errorHandler.js (erreurs)
│   │   ├── services/         stockage.js (dépôt des reçus, liens signés)
│   │   └── utils/            AppError.js, asyncHandler.js
│   └── tests/                api.test.js et outils de test
└── frontend/
    ├── src/
    │   ├── main.jsx          routeur et garde des pages privées
    │   ├── services/api.js   tous les appels à l'API
    │   ├── components/       Login, Layout, Liste, Detail, ScanRecu,
    │   │                     NouvelleFiche, Statistiques
    │   └── utils/            format.js (euros, dates), csv.js (export)
    └── public/_redirects     règle de redirection pour Netlify
```

**Pour retrouver une règle précise :**

| Je cherche… | Fichier |
|---|---|
| Les tarifs du barème | `backend/src/config/bareme.js` |
| Le calcul du total | `backend/src/models/fiche.js` (champ virtuel `total`) |
| Les règles de date d'une dépense | `backend/src/controllers/fiches.controller.js` (`ajouterLigne`) et `frontend/src/utils/format.js` (`bornesDate`) |
| Qui a le droit d'appeler quelle route | `backend/src/routes/fiches.routes.js` |
| La décision sur une dépense | `backend/src/controllers/fiches.controller.js` (`deciderLigne`) |
| La lecture d'un reçu (OCR) | `backend/src/controllers/ocr.controller.js` |
| Les statistiques par type | `backend/src/controllers/stats.controller.js` |

---

## 16. Limites connues et pistes d'amélioration

Une application n'est jamais « finie » : voici les limites connues, avec leur justification.

| Limite | Explication | Piste |
|---|---|---|
| Pagination, filtres et tris faits dans le navigateur | L'API renvoie toute la liste ; les compteurs et la recherche par date utilisent cette liste complète | Passer côté API si le nombre de fiches devient très grand |
| Statistiques calculées dans le navigateur | Le total d'une fiche est calculé, pas stocké : une requête MongoDB ne pourrait pas le sommer directement | Stocker un total figé à la clôture, ou calculer côté API |
| Mois futur à la création d'une fiche | Le formulaire ne propose pas de mois futur, mais l'API ne le refuse pas | Ajouter la même vérification côté API |
| Jeton stocké dans le navigateur (localStorage) | Compromis courant ; la vraie sécurité reste l'API qui revérifie le jeton | Jeton en cookie protégé (`httpOnly`) |
| Lecture des reçus approximative | L'OCR dépend de la qualité de la photo ; c'est pour cela que le visiteur vérifie toujours | Meilleure détection du montant (total, TVA…) |
| API en veille sur l'offre gratuite | Premier appel lent après une période d'inactivité | Offre payante ou appel régulier de `/api/health` |
| Pas de création de comptes dans l'application | Les comptes viennent du jeu de test | Écran d'administration des utilisateurs |

---

## 17. Dépannage

| Problème | Cause probable | Solution |
|---|---|---|
| Page blanche ou « Failed to fetch » à la connexion | `frontend/.env` absent, ou l'API n'est pas lancée | Créer `frontend/.env` avec `VITE_API_URL`, puis `npm run dev` |
| « Identifiants invalides » alors que tout est bon | La base n'a pas été remplie, ou on utilise une autre base | Lancer `npm --prefix backend run seed` |
| Erreur CORS dans la console du navigateur | `CLIENT_URL` ne correspond pas à l'adresse du front | Vérifier `CLIENT_URL=http://localhost:5173` dans `backend/.env` |
| « Trop de tentatives » (429) | Plus de 5 connexions ratées en 15 minutes | Attendre 15 minutes ou redémarrer l'API |
| « Jeton invalide ou expiré » | Session de plus de 8 h, ou `JWT_SECRET` modifié | Se reconnecter |
| L'API ne démarre pas, « MONGODB_URI » | Variable vide ou mauvaise adresse Atlas | Vérifier `backend/.env` et l'accès réseau dans Atlas |
| Le scan de reçu échoue | Variables `S3_*` vides ou fausses | Remplir `S3_*` dans `backend/.env`, ou saisir la dépense à la main |
| Le scan est très lent la première fois | L'OCR télécharge son modèle de langue au premier appel | Patienter, les suivants sont plus rapides |
| La connexion en ligne met une minute | L'API Render était en veille | Ouvrir `/api/health` pour la réveiller avant de commencer |
| Les tests échouent au premier lancement | Téléchargement de la base temporaire | Vérifier la connexion Internet puis relancer `npm test` |

---

## 18. Glossaire

| Terme | Explication simple |
|---|---|
| **API** | Le « serveur » : un programme qui reçoit des demandes du front et répond avec des données |
| **Front** | La partie visible de l'application, dans le navigateur |
| **Route** | Une adresse de l'API qui fait une action précise (par exemple « clôturer une fiche ») |
| **JWT** (jeton) | Un « badge » signé remis à la connexion, présenté à chaque demande pour prouver qui on est |
| **bcrypt** | Méthode qui transforme un mot de passe en empreinte impossible à inverser |
| **CORS** | Règle du navigateur qui décide quels sites ont le droit d'appeler l'API |
| **Zod** | Bibliothèque qui vérifie qu'une donnée a la bonne forme avant de s'en servir |
| **IDOR** | Faille où l'on accède aux données d'un autre en changeant simplement un identifiant dans l'adresse |
| **Injection NoSQL** | Attaque qui glisse une commande dans un champ de formulaire pour tromper la base de données |
| **OCR** | Reconnaissance de texte sur une image : ici, lire le montant et la date d'un ticket |
| **S3 / bucket** | Un espace de stockage de fichiers en ligne ; « privé » veut dire qu'aucun fichier n'est public |
| **Lien signé** | Adresse temporaire qui donne accès à un fichier privé pendant quelques minutes |
| **Document embarqué** | Données imbriquées dans un autre document (les lignes de frais sont dans la fiche) |
| **Champ virtuel** | Valeur calculée à la lecture, jamais enregistrée (le total d'une fiche) |
| **Index unique** | Règle de la base qui interdit deux documents identiques sur certains champs |
| **Seed** | Script qui remplit la base avec des données de démonstration |
| **Barème** | La grille des tarifs des frais forfaitisés |
| **Campagne** | Action du comptable qui clôture d'un coup les fiches restées en saisie sur un mois passé |
