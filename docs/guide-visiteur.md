[← Accueil](../README.md) · **Guide du visiteur** · [Guide du comptable](guide-comptable.md) · [Documentation technique](documentation-technique.md) · [Démonstration](demonstration.md)

# Guide du visiteur

Ce guide explique, **pas à pas et avec des captures d'écran**, comment un visiteur médical GSB remplit sa fiche de frais du mois et la suit jusqu'au remboursement. Aucune connaissance technique n'est nécessaire.

## Sommaire

1. [Ce que vous pouvez faire](#1-ce-que-vous-pouvez-faire)
2. [Se connecter](#2-se-connecter)
3. [Découvrir l'écran « Mes fiches »](#3-découvrir-lécran--mes-fiches-)
4. [Créer la fiche du mois](#4-créer-la-fiche-du-mois)
5. [Remplir les frais forfaitisés](#5-remplir-les-frais-forfaitisés)
6. [Ajouter une dépense hors forfait](#6-ajouter-une-dépense-hors-forfait)
7. [Scanner un reçu](#7-scanner-un-reçu)
8. [Clôturer la fiche](#8-clôturer-la-fiche)
9. [Suivre la fiche après la clôture](#9-suivre-la-fiche-après-la-clôture)
10. [Consulter ses statistiques](#10-consulter-ses-statistiques)
11. [Problèmes fréquents](#11-problèmes-fréquents)

---

## 1. Ce que vous pouvez faire

Chaque mois, vous avez **une seule fiche de frais**. Elle regroupe :

- vos **frais forfaitisés** : kilomètres, repas, nuitées, étapes (le montant est calculé automatiquement avec le barème) ;
- vos **frais hors forfait** : péage, taxi, parking… saisis un par un, avec éventuellement la photo du reçu.

Quand vous avez terminé, vous **clôturez** la fiche. Le comptable la contrôle ensuite. Vous voyez à tout moment où elle en est.

| Barème des forfaits | Tarif |
|---|---|
| Frais kilométrique | 0,62 € par km |
| Repas | 25 € par repas |
| Nuitée | 80 € par nuit |
| Forfait étape | 110 € par étape |

> Vous ne voyez **que vos propres fiches**. Un autre visiteur ne peut pas lire les vôtres, et inversement.

[↑ Retour au sommaire](#sommaire)

---

## 2. Se connecter

1. Ouvrez l'application dans votre navigateur.
2. Saisissez votre **email** et votre **mot de passe**, puis cliquez sur **Se connecter**.

![Page de connexion](images/01-connexion.png)

Si l'email ou le mot de passe est faux, le message **« Identifiants invalides »** s'affiche. Pour des raisons de sécurité, il est volontairement le même dans les deux cas.

![Message d'erreur de connexion](images/02-connexion-erreur.png)

> **Comptes de démonstration** (mot de passe `Test1234`) : `denis.bunisset@gsb.fr`, `sylvain.cottet@gsb.fr`, `louis.tusseau@gsb.fr`.
>
> **Première ouverture un peu lente ?** Sur l'hébergement gratuit, le serveur se met en veille. Le premier chargement peut prendre une minute : c'est normal, il suffit d'attendre.

[↑ Retour au sommaire](#sommaire)

---

## 3. Découvrir l'écran « Mes fiches »

Une fois connecté, vous arrivez sur la liste de vos fiches.

![Liste des fiches du visiteur](images/10-v-liste.png)

- **Menu de gauche** : *Mes fiches*, *Nouvelle fiche*, *Statistiques*. En bas, votre nom, votre rôle et le bouton **Déconnexion**.
- **Tableau** : une ligne par mois, avec l'**état** de la fiche en badge de couleur, son **total** et un lien **Ouvrir**.
- **Rechercher par date** : tapez `06-2026` pour retrouver un mois, ou `15-06-2026` pour un jour précis (le séparateur peut être `-`, `/` ou `.`).
- **Filtre par état** et **tri** (par mois ou par total).
- **Exporter en CSV** : télécharge la liste affichée, lisible dans Excel.

Les états d'une fiche :

| Badge | Signification |
|---|---|
| **Créée** | vous la remplissez, elle est encore modifiable |
| **Clôturée** | vous avez fini, le comptable doit la contrôler |
| **Validée** | le comptable a validé |
| **Mise en paiement** | le remboursement est en cours |
| **Remboursée** | c'est terminé |

[↑ Retour au sommaire](#sommaire)

---

## 4. Créer la fiche du mois

1. Dans le menu, cliquez sur **Nouvelle fiche**.
2. Choisissez le **mois** et l'**année** (le mois en cours est proposé), puis cliquez sur **Créer la fiche**.

![Création d'une fiche](images/12-v-nouvelle.png)

Vous arrivez directement sur la fiche pour saisir vos frais.

> **Une seule fiche par mois.** Si elle existe déjà, l'application refuse et affiche un message. Un mois dans le futur ne peut pas être choisi.

[↑ Retour au sommaire](#sommaire)

---

## 5. Remplir les frais forfaitisés

Ouvrez une fiche à l'état **Créée** (ici juin 2026).

![Fiche à l'état Créée](images/11-v-fiche-creee.png)

L'écran se lit de haut en bas :

- **En haut à droite** : le **total** de la fiche, recalculé à chaque modification.
- **La frise** : les 5 étapes, l'étape actuelle est en gras.
- **Trois cartes** : *Frais forfaitisés*, *Frais hors forfait* et *Historique*.

Pour les forfaits :

1. Saisissez les **quantités** (kilomètres, repas, nuitées, étapes).
2. Le **total estimé des forfaits** se met à jour sous les champs.
3. Cliquez sur **Enregistrer**. Le total en haut de la page est alors mis à jour par le serveur.

[↑ Retour au sommaire](#sommaire)

---

## 6. Ajouter une dépense hors forfait

Dans la carte **Frais hors forfait** :

1. Écrivez le **libellé** (par exemple « Péage A7 »).
2. Saisissez le **montant** en euros.
3. Choisissez la **date** de la dépense.
4. Cliquez sur **Ajouter**.

La ligne apparaît dans la carte et le total augmente.

**Deux règles sur la date** (l'application les applique dès la saisie) :

- la date doit être **dans le mois de la fiche** (une fiche de juin n'accepte que des dates de juin) ;
- la date ne peut **pas être dans le futur**.

[↑ Retour au sommaire](#sommaire)

---

## 7. Scanner un reçu

Plutôt que de tout saisir, vous pouvez **photographier un reçu** : l'application lit le montant et la date, et **vous propose** des valeurs. **Rien n'est enregistré tant que vous n'avez pas confirmé.**

1. Dans la carte *Frais hors forfait*, cliquez sur **Scanner un reçu**.
2. Choisissez la photo du reçu (image uniquement, 5 Mo maximum).
3. Patientez pendant « Lecture du reçu en cours… » (la première lecture est plus longue).
4. Vérifiez la **proposition** à droite de la photo.

![Proposition de l'application après lecture du reçu](images/14-v-scan.png)

- **Montant** et **Date** sont pré-remplis. Une pastille verte « lecture fiable » indique que l'application est sûre de sa lecture ; une pastille orange « à vérifier » vous invite à contrôler.
- Le **Libellé** est **à compléter** : l'application ne le devine pas.
- Corrigez ce qui doit l'être, puis cliquez sur **Confirmer le frais**.

La dépense est ajoutée à la fiche avec le reçu attaché, et le total est mis à jour.

![Fiche après confirmation du reçu](images/15-v-fiche-apres-scan.png)

> Le reçu est conservé dans un espace **privé**. Seuls vous et le comptable pouvez le revoir, via le lien **voir le reçu** de la ligne, valable quelques minutes.

[↑ Retour au sommaire](#sommaire)

---

## 8. Clôturer la fiche

Quand tout est saisi, cliquez sur **Clôturer la fiche** (carte *Historique*, en bas à droite).

> **Attention, c'est définitif.** Une fois clôturée, la fiche **n'est plus modifiable** : plus de forfait, plus de dépense à ajouter. Vérifiez bien avant de cliquer.

La fiche passe à l'état **Clôturée** et attend le contrôle du comptable.

![Fiche clôturée](images/13-v-fiche-cloturee.png)

[↑ Retour au sommaire](#sommaire)

---

## 9. Suivre la fiche après la clôture

Rouvrez la fiche quand vous voulez : la **frise** avance à mesure que le comptable agit, et l'**historique** indique **qui** a fait **quoi** et **quand**.

**Si le comptable refuse une dépense** : elle apparaît barrée avec la mention **Refusé** et le **motif** écrit par le comptable. Elle n'est plus comptée dans le total.

![Fiche remboursée, avec une dépense refusée et son motif](images/18-v-fiche-avec-refus.png)

**Si le comptable reporte une dépense** : elle quitte la fiche du mois et se retrouve sur la fiche du **mois suivant**. Pensez-y avant de clôturer ce mois-là, car une fiche déjà clôturée ne peut plus recevoir de dépense.

**Quand tout est fini**, la fiche est **Remboursée**.

![Fiche remboursée](images/16-v-fiche-remboursee.png)

[↑ Retour au sommaire](#sommaire)

---

## 10. Consulter ses statistiques

Le menu **Statistiques** affiche **vos** chiffres : nombre de fiches, montant remboursé, montant en attente, graphique des 12 derniers mois et répartition par état.

![Statistiques du visiteur](images/17-v-stats.png)

[↑ Retour au sommaire](#sommaire)

---

## 11. Problèmes fréquents

| Ce que vous voyez | Pourquoi | Que faire |
|---|---|---|
| « Identifiants invalides » | email ou mot de passe faux | revérifier la saisie (le mot de passe distingue majuscules et minuscules) |
| Un message « Too many requests, please try again later » | plus de 5 connexions ratées en 15 minutes (message du serveur, en anglais) | attendre 15 minutes, puis réessayer |
| Vous êtes renvoyé à la page de connexion | la session dure 8 heures | se reconnecter |
| « La date doit être dans le mois de la fiche » | la date n'est pas dans le mois de la fiche | choisir une date du bon mois |
| « Une dépense ne peut pas être datée dans le futur » | date postérieure à aujourd'hui | corriger la date |
| « Fiche non modifiable » | la fiche est déjà clôturée | on ne peut plus la changer ; la dépense devra être traitée avec le comptable |
| « Le fichier doit être une image » | le reçu n'est pas une photo | envoyer une image (JPG, PNG…) |
| Le montant du reçu est faux ou vide | l'écriture est difficile à lire | corriger le montant à la main avant de confirmer |
| Un mois a déjà une fiche | une seule fiche par mois | ouvrir la fiche existante |

---

[← Accueil](../README.md) · **Guide du visiteur** · [Guide du comptable](guide-comptable.md) · [Documentation technique](documentation-technique.md) · [Démonstration](demonstration.md)
