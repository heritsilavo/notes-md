# Session 035 — Sélecteur d’applications

Date : 17 décembre 2026
Branche : `feature/app-concept`, créée depuis `develop` au commit `dc60191`.
État initial : arbre suivi propre ; `AGENT.md` non suivi, préservé.

## Objectif et changements

Ajouter un accès au concept des applications depuis l’accueil des notes : un bouton avec neuf points au-dessus de la recherche ouvre les destinations Notemd · Notes et Roadmaps. Le bouton Roadmaps adjacent à la recherche a été retiré car le sélecteur le remplace.

- `src/components/HomeScreen/HomeScreenHeader/HomeScreenHeader.tsx` : sélecteur, menu et disposition de l’en-tête.
- `codex/PROJECT_STATUS.md` : état de la branche et résumé du changement.

Le retour existant « Accueil » depuis Roadmaps demeure la voie de retour vers les notes. Aucun modèle de données ni navigation globale n’a été changé.

## Vérifications

Aucun build ni test automatisé n’a été lancé. Le diff a été relu ; vérification visuelle sur émulateur restant à faire.
