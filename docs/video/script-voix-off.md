# Texte de la vidéo (voix off)

La vidéo [presentation-gsb-applifrais.mp4](presentation-gsb-applifrais.mp4) est muette, avec des sous-titres incrustés. Ce texte reprend ces sous-titres dans l'ordre : il peut servir de **script pour la présenter à l'oral** ou pour enregistrer une voix off.

[← Accueil](../../README.md) · [Démonstration](../demonstration.md)


## Introduction

- GSB AppliFrais est une application web de gestion des frais des visiteurs médicaux du laboratoire GSB.
- Chaque mois, le visiteur remplit une fiche de frais et la clôture. Le comptable la contrôle, la valide, la met en paiement, puis la marque remboursée.
- L'application tient en trois blocs : le front React affiche, l'API Express décide, et la base MongoDB et le stockage des reçus conservent les données.

## 1. Le visiteur

- Connexion : on saisit son email et son mot de passe. Voyons d'abord ce qui se passe avec un mauvais mot de passe.
- Le message est volontairement le même quelle que soit l'erreur : l'application ne renseigne pas un attaquant.
- Voici « Mes fiches » : une ligne par mois, avec l'état de la fiche et son total. Le visiteur ne voit que ses propres fiches.
- On peut rechercher par date, filtrer par état, trier, et exporter la liste en CSV.
- Pour créer sa fiche, le visiteur choisit le mois : une seule fiche par mois, et jamais dans le futur.
- Voici la fiche de juin. En haut, le total et la frise des cinq étapes. En dessous, trois cartes : forfaits, hors forfait et historique.
- D'abord les frais forfaitisés : le visiteur indique ses quantités, ici deux repas.
- Le total passe de 74,30 € à 124,30 € : il est recalculé par le serveur avec le barème, jamais par le navigateur.
- Ensuite une dépense hors forfait : un libellé, un montant, une date.
- La date doit être dans le mois de la fiche et ne peut pas être dans le futur : le formulaire et le serveur le vérifient.
- Plus rapide : scanner un reçu. L'application lit le montant et la date sur la photo.
- Lecture du reçu en cours : c'est de la reconnaissance de texte (OCR). La première lecture est plus longue.
- L'application propose, le visiteur vérifie : rien n'est enregistré tant qu'il n'a pas confirmé. Le libellé reste à compléter.
- La dépense est ajoutée avec son reçu, conservé dans un espace privé. Le total est à jour.
- Cette fiche reste ouverte : on ne la clôturera qu'à la fin, après le passage du comptable.

## 2. Le comptable

- Place au comptable. Il se connecte avec son propre compte.
- Il voit les fiches de tous les visiteurs. Trois compteurs en haut : à valider, en paiement, remboursées.
- Il peut rechercher un visiteur par son nom.
- Voici la fiche de mai de Denis, clôturée. Pour chaque dépense hors forfait, le comptable choisit : valider, refuser ou reporter.
- Un refus exige un motif, qui sera lu par le visiteur.
- Le taxi est barré, marqué « Refusé », et le total baisse : une dépense refusée n'est plus comptée.
- Le parking, lui, est reporté : il quitte la fiche de mai et passe sur celle de juin.
- Il n'y a plus que les forfaits sur la fiche de mai. On peut maintenant la valider.
- La fiche avance dans l'ordre, sans sauter d'étape : validée, puis mise en paiement, puis remboursée.
- L'historique garde la trace de chaque étape : qui l'a faite, et quand.

## 3. Retour au visiteur

- De retour chez Denis.
- Sur la fiche de mai, désormais remboursée, le taxi apparaît refusé avec son motif.
- Sur la fiche de juin, le parking reporté est bien arrivé. Tout est saisi : on peut clôturer.
- La fiche est clôturée : elle n'est plus modifiable, et attend le contrôle du comptable.

## 4. Campagne et statistiques

- Certains visiteurs oublient de clôturer leur fiche. La campagne de fin de mois les clôture d'office.
- Une confirmation est demandée, car les visiteurs ne pourront plus modifier ces fiches.
- Seules les fiches des mois passés sont concernées : celle du mois en cours n'est jamais touchée.
- La liste s'exporte en CSV, lisible directement dans Excel.
- Les statistiques : compteurs, montant par mois, remboursé par type de frais et classement des visiteurs.

## 5. Sous le capot

- Sous le capot, la sécurité est vérifiée côté serveur : mots de passe hachés, jeton signé, droits par rôle, données validées et reçus dans un espace privé.
- Chaque demande traverse sept contrôles : jeton, rôle, validité des données, identifiant, existence de la fiche, propriété et état. Au premier échec, l'API s'arrête avec un code d'erreur clair.
- Vingt-quatre tests automatiques vérifient les droits, la vie d'une fiche, les règles de date, les décisions du comptable et la campagne, sur une base temporaire.
- L'application est déployée en ligne : le front sur Netlify, l'API sur Render, la base sur MongoDB Atlas et les reçus sur Backblaze.

## Conclusion

- Toute la documentation est dans le dépôt GitHub : guides du visiteur et du comptable, documentation technique et démonstration pas à pas. Merci de votre attention.
