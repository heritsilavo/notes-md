# 019 — Formulaires Finance dans une fenêtre modale

## Contexte

Dans Finance, certains formulaires étaient affichés directement dans la page (opérations, épargne, charges récurrentes, enveloppes, rapprochement), et d’autres dans des `Dialog` propres à chaque écran. L’ergonomie n’était pas homogène.

## Décision

- Tous les formulaires d’action Finance s’ouvrent dans un composant commun : `src/modules/finance/components/FinanceFormModal/FinanceFormModal.tsx`. Il s’appuie sur `Portal` et `Modal` de react-native-paper, avec un en-tête (titre et bouton fermer), un contenu défilant et des actions en bas.
- L’action qui ouvre le formulaire est un bouton sur la page ; la modale se ferme après un enregistrement réussi.
- Les règles de validation, les messages d’erreur et les appels de service ne changent pas.
- Dans l’écran Opérations, le bouton « Nouvelle opération » de l’accueil Finance ouvre directement la modale (paramètre de navigation `openForm`).

## Périmètre laissé en ligne

- Paramètres Finance : page de configuration, pas une action.
- Scénarios de l’écran Activités : simulateur sans enregistrement.
- « Affectations prévues » de l’épargne, générer et ignorer des échéances, pause et reprise, navigation par semaine : actions ou écrans sans formulaire d’enregistrement.

Voir le [compte rendu 067](../sessions/067-finance-form-modals.md).
