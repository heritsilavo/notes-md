# Décision 016 — Dates journalières des activités Finance

Date — 24 décembre 2026

## Contexte

Les inventaires et les cycles sont saisis au jour. Les transactions Finance et la clôture utilisent aussi des heures. Un achat ou une clôture saisis le même jour pouvaient être refusés parce que leur heure précédait l’heure technique de l’inventaire ou du début du cycle.

## Décision

- Pour un achat lié au stock ou une clôture, placer un événement après l’événement de référence lorsque les deux appartiennent au même jour local à Madagascar.
- Conserver le jour de la transaction Finance et son horodatage original. Pour le stock, l’ordre des mouvements du jour reste déterminé par la séquence.
- Continuer à refuser les événements d’un jour antérieur au mouvement de stock ou au début du cycle.
- Aucun changement de schéma ni réécriture des données existantes.

Voir la [recette globale](../sessions/063-finance-recette-globale.md).
