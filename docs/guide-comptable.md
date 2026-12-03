[← Accueil](../README.md) · [Guide du visiteur](guide-visiteur.md) · **Guide du comptable** · [Documentation technique](documentation-technique.md) · [Démonstration](demonstration.md)

# Guide du comptable

Ce guide explique, **pas à pas et avec des captures d'écran**, comment le comptable GSB contrôle les fiches de frais des visiteurs, décide pour chaque dépense, puis fait avancer la fiche jusqu'au remboursement.

## Sommaire

1. [Votre rôle](#1-votre-rôle)
2. [Se connecter](#2-se-connecter)
3. [Découvrir l'écran « Toutes les fiches »](#3-découvrir-lécran--toutes-les-fiches-)
4. [Rechercher, filtrer, trier, exporter](#4-rechercher-filtrer-trier-exporter)
5. [Contrôler une fiche clôturée](#5-contrôler-une-fiche-clôturée)
6. [Décider pour chaque dépense : valider, refuser, reporter](#6-décider-pour-chaque-dépense--valider-refuser-reporter)
7. [Valider, mettre en paiement, rembourser](#7-valider-mettre-en-paiement-rembourser)
8. [La campagne de fin de mois](#8-la-campagne-de-fin-de-mois)
9. [Les statistiques](#9-les-statistiques)
10. [Problèmes fréquents](#10-problèmes-fréquents)

---

## 1. Votre rôle

Les visiteurs remplissent leur fiche et la clôturent. **Vous prenez ensuite le relais** :

```
Clôturée  →  Validée  →  Mise en paiement  →  Remboursée
```

Vous **voyez toutes les fiches** de tous les visiteurs, mais vous **ne saisissez pas** de frais à leur place : le contrôle est séparé de la saisie.

| Vous pouvez | Vous ne pouvez pas |
|---|---|
| décider pour chaque dépense hors forfait (valider, refuser avec motif, reporter) | créer une fiche ou saisir des frais |
| valider une fiche, la mettre en paiement, la marquer remboursée | modifier les quantités d'un visiteur |
| clôturer d'un coup les fiches en retard (campagne) | |
| rechercher par visiteur, exporter en CSV, consulter toutes les statistiques | |

Chaque action que vous faites est **datée et signée** dans l'historique de la fiche.

[↑ Retour au sommaire](#sommaire)

---

## 2. Se connecter

Ouvrez l'application, saisissez votre email et votre mot de passe, puis cliquez sur **Se connecter**.

![Page de connexion](images/01-connexion.png)

> **Compte de démonstration** : `sylvie.lacombe@gsb.fr`, mot de passe `Test1234`.
>
> **Première ouverture un peu lente ?** Sur l'hébergement gratuit, le serveur se met en veille. Le premier chargement peut prendre une minute.

[↑ Retour au sommaire](#sommaire)

---

## 3. Découvrir l'écran « Toutes les fiches »

![Liste de toutes les fiches (comptable)](images/20-c-liste.png)

De haut en bas :

1. **Trois compteurs** : fiches **à valider** (clôturées), **en paiement**, **remboursées**.
2. **La campagne de validation** (voir [la section 8](#8-la-campagne-de-fin-de-mois)).
3. **Les outils de recherche** : par date, par visiteur, par état, tri, export CSV.
4. **Le tableau** : mois, visiteur, état, total et actions. Il affiche 6 fiches par page, avec les boutons **Précédent** et **Suivant** en bas.

Dans la colonne d'action, le **bouton proposé dépend de l'état** de la fiche :

| État de la fiche | Bouton dans la liste |
|---|---|
| Clôturée | **Valider** |
| Validée | **Mettre en paiement** |
| Mise en paiement | **Marquer remboursée** |
| Créée ou Remboursée | aucun (juste **Ouvrir**) |

[↑ Retour au sommaire](#sommaire)

---

## 4. Rechercher, filtrer, trier, exporter

- **Rechercher un visiteur** : tapez une partie de son nom ou prénom (sans tenir compte des accents ni des majuscules).

![Recherche d'un visiteur](images/21-c-filtre-visiteur.png)

- **Rechercher par date** : `05-2026` affiche les fiches de mai 2026 ; `12-05-2026` affiche les fiches où il s'est passé quelque chose ce jour-là (dépense datée ou changement d'état). Les séparateurs `-`, `/` et `.` sont acceptés.
- **Filtrer par état** avec la liste déroulante.
- **Trier** par mois (récent ou ancien) ou par total (élevé ou faible).
- **Exporter en CSV** : télécharge exactement ce qui est affiché (filtres et tri compris), au format lisible dans Excel en français.

[↑ Retour au sommaire](#sommaire)

---

## 5. Contrôler une fiche clôturée

Cliquez sur **Ouvrir** à droite d'une fiche **Clôturée** (ici, mai 2026 de Denis Bunisset).

![Fiche clôturée à contrôler](images/22-c-fiche-a-decider.png)

- **Frais forfaitisés** : les quantités saisies par le visiteur (lecture seule pour vous).
- **Frais hors forfait** : chaque dépense, avec sa date, son libellé, son montant et trois boutons **Valider**, **Refuser**, **Reporter**. Si le visiteur a joint un reçu, un lien **voir le reçu** ouvre la photo (lien temporaire de 5 minutes).
- **Historique** : qui a fait quoi, et quand.
- **Bouton Valider** (en bas à droite) : fait avancer la fiche.

[↑ Retour au sommaire](#sommaire)

---

## 6. Décider pour chaque dépense : valider, refuser, reporter

Pour **chaque dépense hors forfait**, vous choisissez l'une des trois décisions.

| Décision | Effet |
|---|---|
| **Valider** | la dépense est acceptée et comptée dans le total |
| **Refuser** | la dépense est écartée : elle n'est plus comptée ; un **motif est obligatoire** |
| **Reporter** | la dépense quitte cette fiche et passe sur la fiche du **mois suivant** du visiteur |

### Refuser une dépense

1. Cliquez sur **Refuser** sur la ligne concernée.
2. Saisissez le **motif** (200 caractères au maximum). Il est obligatoire : sans motif, le refus est impossible.
3. Cliquez sur **Confirmer** (ou **Annuler** pour renoncer).

![Saisie du motif de refus](images/23-c-refus-motif.png)

La dépense apparaît **barrée**, avec le badge **Refusé** et son motif. Le **total baisse** automatiquement. Le visiteur verra ce motif sur sa fiche. Vous pouvez encore changer d'avis : les boutons **Valider** et **Refuser** restent proposés.

![Dépense refusée avec son motif](images/24-c-apres-refus.png)

### Reporter une dépense

Cliquez sur **Reporter** : la dépense disparaît de la fiche de mai et se retrouve sur celle de juin du même visiteur. Le total de mai baisse d'autant.

![Dépense reportée : elle n'est plus sur la fiche de mai](images/25-c-apres-report.png)

Deux situations à connaître :

- si la fiche du mois suivant **n'existe pas**, l'application la **crée** pour accueillir la dépense ;
- si cette fiche du mois suivant est **déjà clôturée**, le report est **refusé** (« La fiche de … est déjà clôturée : report impossible »), car on ne peut plus rien y ajouter.

> Une dépense **refusée** ne peut pas être reportée.

[↑ Retour au sommaire](#sommaire)

---

## 7. Valider, mettre en paiement, rembourser

Une fois toutes les dépenses traitées, faites avancer la fiche **dans l'ordre** : on ne peut pas sauter d'étape.

1. **Valider** : la fiche passe de *Clôturée* à *Validée*.

   ![Fiche validée](images/26-c-fiche-validee.png)

2. **Mettre en paiement** : *Validée* → *Mise en paiement*.
3. **Marquer remboursée** : *Mise en paiement* → *Remboursée*.

![Fiche remboursée avec son historique complet](images/27-c-fiche-remboursee.png)

Ces boutons existent **dans la fiche** et **dans la liste**. La **frise** avance et l'**historique** garde la trace de chaque étape, avec votre nom et la date.

> Si vous cliquez sur une étape qui n'est plus possible (par exemple valider une fiche déjà validée), l'application affiche « Action impossible dans cet état ».

[↑ Retour au sommaire](#sommaire)

---

## 8. La campagne de fin de mois

Certains visiteurs oublient de clôturer leur fiche. La **campagne** les clôture **d'un coup, d'office**.

1. Sur la liste, dans le bloc **Campagne de validation**, cliquez sur **Lancer la campagne**.
2. Une confirmation apparaît : « Les visiteurs ne pourront plus les modifier. Confirmer ? ».

   ![Confirmation de la campagne](images/28-c-campagne.png)

3. Cliquez sur **Clôturer les fiches en retard**.

Un message indique combien de fiches ont été clôturées.

![Résultat de la campagne](images/29-c-campagne-resultat.png)

**À savoir :**

- seules les fiches **Créées** d'un **mois passé** sont concernées ;
- la fiche du **mois en cours** n'est **jamais** touchée ;
- relancer la campagne ensuite ne fait rien : « Aucune fiche en retard ».

[↑ Retour au sommaire](#sommaire)

---

## 9. Les statistiques

Le menu **Statistiques** donne la vue d'ensemble.

![Statistiques du comptable](images/30-c-stats.png)

- **Compteurs** : nombre de fiches, montant remboursé, montant en attente de remboursement.
- **Graphique** : montant des fiches sur les 12 derniers mois.
- **Remboursé par type de frais forfaitaire** : kilomètres, repas, nuitées (réservé au comptable).
- **Classement des visiteurs** de l'année.
- **Fiches par état** : nombre et montant pour chaque état.

[↑ Retour au sommaire](#sommaire)

---

## 10. Problèmes fréquents

| Ce que vous voyez | Pourquoi | Que faire |
|---|---|---|
| « Un motif est obligatoire pour refuser une dépense » | refus sans motif | saisir un motif |
| « La fiche de … est déjà clôturée : report impossible » | la fiche du mois suivant est déjà clôturée | valider ou refuser la dépense à la place |
| « Seule une fiche clôturée peut être contrôlée » | on décide sur une dépense d'une fiche qui n'est pas à l'état Clôturée | attendre que le visiteur clôture, ou lancer la campagne |
| « Action impossible dans cet état » | l'étape demandée n'est pas la suivante | vérifier l'état actuel de la fiche |
| Pas de bouton Valider sur une fiche | la fiche est encore *Créée* (le visiteur n'a pas clôturé) | attendre le visiteur ou lancer la campagne si le mois est passé |
| Vous êtes renvoyé à la page de connexion | la session dure 8 heures | se reconnecter |

---

[← Accueil](../README.md) · [Guide du visiteur](guide-visiteur.md) · **Guide du comptable** · [Documentation technique](documentation-technique.md) · [Démonstration](demonstration.md)
