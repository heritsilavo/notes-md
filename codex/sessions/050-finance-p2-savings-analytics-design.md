# Session 050 — Cadrage P2 : épargne et analyses

Date : 22 décembre 2026

## Objectif

Définir comment les affectations d’épargne s’adossent à la trésorerie réelle sans créer de double comptage, puis cadrer les métriques et parcours P2 avant leur implémentation.

## Contexte Git

- Branche : `codex/finance-audit`, HEAD de départ `21b1fde197ced06cc2ef670cc118a1d9aa403faa`.
- Changements Finance P1, changements documentaires précédents et fichiers non suivis existants préservés.
- Aucun changement indexé avant cette session ; aucun commit ni push effectué.

## Décisions de cadrage

- Un objectif n’est pas un compte. Une affectation est une partie du solde réel d’un compte et ne modifie ni le solde, ni les dépenses, ni la trésorerie globale.
- L’affectation réduit uniquement le montant libre ; elle doit être couverte par un solde connu. Une dépense utilisant une réserve lie une libération explicite à l’unique transaction réelle. Un transfert avec réserve peut être accompagné d’une réaffectation atomique.
- Les affectations d’ouverture progressent l’objectif sans compter comme contribution de période. Les transferts et réaffectations restent neutres. Une contribution planifiée reste prévue.
- Les métriques P2 sont déterministes, explicables et marquées réel/prévu/estimé/inconnu. Les projections ne déduisent pas deux fois les réserves.
- Les charges récurrentes créent des occurrences prévues idempotentes ; seul un paiement confirmé devient une transaction réelle, une seule fois.
- Le schéma P1 v7 n’est pas modifié ; une migration additive v8 sera conçue seulement au démarrage de l’implémentation P2.

## Fichiers concernés

- `codex/decisions/012-finance-savings-allocation-and-analytics.md` — décision de cadrage et critères futurs.
- `codex/decisions/README.md` — index de la décision 012.
- `codex/FINANCE/03-domain-model.md` — concepts et invariants P2.
- `codex/FINANCE/02-plan.md` — périmètre et ordre proposé P2.
- `codex/FINANCE/04-risks-and-migrations.md` — questions ouvertes et migration v8 future.
- `codex/PROJECT_STATUS.md` — état P2 non implémenté.

## Vérifications

- Contrôle de cohérence avec le code P1 et les exigences épargne/analyses déjà présentes dans les documents Finance.
- Aucun test ni build lancé : cette session ne modifie que la documentation.
- `git diff --check` : aucune erreur.
- Aucun commit ni push effectué.
