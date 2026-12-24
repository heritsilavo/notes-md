# Session 049 — Validation Finance sur émulateur acceptée

Date : 22 décembre 2026

## Objectif

Consigner le choix de l’utilisateur de considérer les validations Android sur émulateur suffisantes pour P1 et de reporter le contrôle sur téléphone physique.

## Contexte Git

- Branche : `codex/finance-audit`, commit de départ `21b1fde197ced06cc2ef670cc118a1d9aa403faa`.
- Changements Finance déjà présents dans l’arbre de travail préservés ; aucun changement indexé avant cette session.
- Aucun commit ni push effectué.

## Décision

- L’utilisateur demande de sauter le contrôle sur téléphone Android physique tant que les essais sur émulateur sont bons.
- Les parcours UI, la migration v6 → v7, les contrôles de sandbox et de chiffrement ont déjà été vérifiés sur émulateur Android.
- Le contrôle sur téléphone physique et les règles OEM de transfert appareil-à-appareil sont reportés ; ils ne bloquent pas P1.
- Le contrôle iOS reste hors périmètre courant, conformément à la décision précédente.

## Documentation mise à jour

- `codex/PROJECT_STATUS.md`
- `codex/FINANCE/02-plan.md`
- `codex/FINANCE/04-risks-and-migrations.md`
- `codex/decisions/010-finance-local-profile.md`
- `codex/decisions/README.md`

## Vérifications

- Aucun test ni build supplémentaire lancé ; cette session consigne le choix de périmètre.
- `git diff --check` : aucune erreur.
- Aucun commit ni push effectué.
