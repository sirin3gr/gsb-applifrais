[← Accueil](../README.md) · [Guide du visiteur](guide-visiteur.md) · [Guide du comptable](guide-comptable.md) · [Documentation technique](documentation-technique.md) · **Démonstration**

# Démonstration en 5 minutes

Ce scénario raconte la vie d'une fiche **du début à la fin**, en passant par les deux rôles. **L'ordre compte** : il est choisi pour que tout fonctionne sans surprise. Chaque étape renvoie vers le guide qui la détaille.

> 🎬 Préférez-vous regarder ? La [vidéo de présentation](video/presentation-gsb-applifrais.mp4) montre ce parcours en images ([texte de la vidéo](video/script-voix-off.md)).

## Avant de commencer

- **Application en ligne** : https://gsb-applifrais.netlify.app/login (la première ouverture peut prendre une minute : le serveur gratuit se réveille).
- **Ou en local** : voir [l'installation](documentation-technique.md#10-guide-pas-à-pas--installer-et-lancer).
- Mot de passe de tous les comptes : `Test1234`.

| Rôle | Compte |
|---|---|
| Visiteur | `denis.bunisset@gsb.fr` |
| Comptable | `sylvie.lacombe@gsb.fr` |

(Deux autres visiteurs existent : `sylvain.cottet@gsb.fr` et `louis.tusseau@gsb.fr`.)

---

## Partie A : le visiteur remplit sa fiche (Denis Bunisset)

1. [Se connecter](guide-visiteur.md#2-se-connecter) avec `denis.bunisset@gsb.fr`.
2. Observer [la liste « Mes fiches »](guide-visiteur.md#3-découvrir-lécran--mes-fiches-) : trois fiches (04, 05 et 06/2026).
3. Ouvrir la fiche **06-2026** (état « Créée ») : total **74,30 €**.
4. [Saisir 2 repas](guide-visiteur.md#5-remplir-les-frais-forfaitisés) puis **Enregistrer** : le total passe à **124,30 €**.
5. [Ajouter une dépense](guide-visiteur.md#6-ajouter-une-dépense-hors-forfait) : « Taxi », `20`, le `15/06/2026` : le total passe à **144,30 €**.
6. **Tester une règle** : essayer une date en juillet. Le champ date la refuse (et le serveur la refuserait aussi).
7. [Scanner un reçu](guide-visiteur.md#7-scanner-un-reçu) : choisir une photo, vérifier la proposition, compléter le libellé, confirmer.
8. **Ne pas clôturer maintenant** : on le fait à la partie C.

## Partie B : le comptable contrôle (Sylvie Lacombe)

1. Se déconnecter, puis se connecter avec `sylvie.lacombe@gsb.fr`.
2. Voir [Toutes les fiches](guide-comptable.md#3-découvrir-lécran--toutes-les-fiches-) et [essayer la recherche](guide-comptable.md#4-rechercher-filtrer-trier-exporter) « bunisset ».
3. Ouvrir la fiche **05-2026 de Bunisset** (« Clôturée »).
4. [**Refuser** le taxi](guide-comptable.md#6-décider-pour-chaque-dépense--valider-refuser-reporter) avec un motif : le montant est barré, le total baisse.
5. **Reporter** le parking : il passe sur la fiche de juin de Denis.
6. [**Valider**, **Mettre en paiement**, puis **Marquer remboursée**](guide-comptable.md#7-valider-mettre-en-paiement-rembourser). L'historique de la fiche garde chaque étape.

## Partie C : retour au visiteur

1. Se reconnecter en Denis : sa fiche de juin contient le **parking reporté**.
2. Ouvrir la fiche 06-2026 et [la clôturer](guide-visiteur.md#8-clôturer-la-fiche).
3. Sur la fiche de mai, le taxi apparaît [**refusé avec son motif**](guide-visiteur.md#9-suivre-la-fiche-après-la-clôture).

> Si l'on clôturait la fiche de juin **avant** le report, le report serait refusé : on ne peut pas ajouter une dépense sur une fiche déjà clôturée. C'est voulu.

## Partie D : la campagne de fin de mois (comptable)

1. En comptable, [lancer la campagne](guide-comptable.md#8-la-campagne-de-fin-de-mois) et confirmer.
2. Toutes les fiches encore « Créées » d'un **mois passé** sont clôturées d'un coup, et un message donne leur nombre.
3. *Pour voir la règle du « mois en cours »* : créer d'abord, en visiteur, une fiche pour le mois actuel ([Nouvelle fiche](guide-visiteur.md#4-créer-la-fiche-du-mois)), puis relancer la campagne en comptable. Cette fiche-là n'est **pas** clôturée.

## Partie E : statistiques et export

1. Ouvrir [Statistiques](guide-comptable.md#9-les-statistiques) : compteurs, graphique, total par type de frais, classement des visiteurs.
2. Sur la liste, **Exporter en CSV** : le fichier contient les fiches affichées et s'ouvre dans Excel.

---

## Remettre la démonstration à zéro

Les actions ci-dessus modifient la base. Pour repartir d'un état propre, en local :

```powershell
npm --prefix backend run seed
```

Puis se déconnecter et se reconnecter. Les [fiches du jeu de test](documentation-technique.md#10-guide-pas-à-pas--installer-et-lancer) sont décrites dans la documentation technique.

---

[← Accueil](../README.md) · [Guide du visiteur](guide-visiteur.md) · [Guide du comptable](guide-comptable.md) · [Documentation technique](documentation-technique.md) · **Démonstration**
