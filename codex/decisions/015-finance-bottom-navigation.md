# Décision 015 — navigation mobile Finance

Date : 23 décembre 2026
Statut — implémentée et vérifiée sur émulateur Android.

## Décision

P5 place une barre de navigation Finance au bas de l’écran. Les cinq destinations visibles sont Accueil, Opérations, Comptes, Épargne et Plus. Plus donne accès aux enveloppes, aux activités et à l’élevage, aux analyses et au rapprochement, aux charges récurrentes ainsi qu’aux paramètres et à la sauvegarde.

## Comportement retenu

- La destination active est signalée par son icône et son libellé. Plus reste sélectionné dans ses pages secondaires.
- Les écrans déjà ouverts restent montés pendant la navigation. Le bouton Retour Android et les boutons Retour des pages secondaires retrouvent la destination précédente.
- La barre respecte les zones système et se masque pendant la saisie au clavier. Les écrans et les données Finance existants restent inchangés dans leur fonctionnement.
- Le navigateur utilise les composants de React Navigation déjà présents. Aucun changement de schéma ni ajout de dépendance n’est nécessaire.

## Références

- [Plan d’intégration Finance](../FINANCE/02-plan.md)
- [Session 060 — cadrage P4 et P5](../sessions/060-finance-p4-export-p5-navigation.md)
- [Session 062 — réalisation et validation P5](../sessions/062-finance-p5-bottom-navigation.md)
