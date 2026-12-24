# Session 055 — Cadrage des activités et cycles d’élevage Finance P3

Date : 23 décembre 2026

## Objectif

Définir un périmètre P3 exploitable pour l’intégration des activités et de l’élevage, en tenant compte de Finance P1/P2 et du besoin Android uniquement exprimé pour l’instant. L’intervention porte sur le cadrage documentaire ; aucun code ni schéma n’est modifié.

## Contexte Git

- Branche : `codex/finance-audit`.
- HEAD : `21b1fde197ced06cc2ef670cc118a1d9aa403faa`.
- Des fichiers Finance et documents de sessions P1/P2 sont déjà modifiés ou non suivis dans le workspace. Ils ont été préservés.
- Aucun changement n’a été indexé, commité ou poussé pendant cette session.

## Sources consultées

- `AGENTS.md`, `codex/PROJECT_CONTEXT.md`, `codex/PROJECT_MEMORY.md`, `codex/PROJECT_STATUS.md`.
- Le cahier des charges et le pack de référence sous `codex/FINANCE/`.
- `codex/FINANCE/02-plan.md`, `03-domain-model.md`, `04-risks-and-migrations.md`.
- Schéma, migrations, modèles et services Finance présents dans le workspace.
- Décision 012 et session 054 pour les invariants des opérations P2.

## Cadrage proposé

- Activités et cycles sont analytiques, pas des comptes de trésorerie.
- Les transactions réelles et planifiées existantes restent les sources des flux monétaires. Une association de coût P3 ne crée pas de deuxième transaction.
- Le suivi des effectifs par lots est proposé, avec journal des entrées/sorties et réconciliation explicite.
- Les consommables achetés en stock sont des sorties de trésorerie au paiement et ne deviennent coûts de cycle qu’à leur consommation/attribution.
- Les ventes confirmées, encaissements, coûts de cycle, stock restant et équipement durable doivent être montrés séparément.
- Les métriques sont calculées sans persistance, déclarent leurs hypothèses et sont provisoires ou inconnues quand la base est incomplète.
- Le snapshot C01 ne doit pas être importé automatiquement. Les données de reprise demandent inventaire et confirmation utilisateur.
- Une migration additive candidate v9 pourra être conçue après décision des politiques métier ; aucune implémentation n’est engagée ici.

## Fichiers documentaires concernés

- `codex/FINANCE/05-p3-activities-and-livestock.md` — périmètre, concepts, calculs, choix et validations futures.
- `codex/decisions/013-finance-p3-livestock-scope.md` — proposition et décisions ouvertes.
- `codex/FINANCE/02-plan.md`, `03-domain-model.md`, `04-risks-and-migrations.md` — intégration du cadrage dans le plan existant.
- `codex/PROJECT_MEMORY.md`, `codex/PROJECT_STATUS.md`, `codex/decisions/README.md` — état et index du projet.

## Vérifications

- Vérification du schéma/code courant : schéma v8, aucune entité ou association P3 détectée dans les sources Finance consultées.
- Aucun test automatisé, lint, typecheck, build ou essai émulateur n’a été exécuté : il n’y a pas de changement de code à valider.
- À vérifier après décisions métier : migration isolée v8 → v9, conservation Notes/Roadmaps et Finance, idempotence paiement/encaissement, calculs et réconciliation des effectifs/stocks, SQLite et persistance Android.

## État final

La proposition documentaire est prête à être relue. Les règles de suivi en lot, reconnaissance des ventes, valorisation des stocks, équipement durable et reprise de C01 restent ouvertes. Le code et le schéma restent inchangés en v8.
