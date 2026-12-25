# 065 — Catégories Finance locales

## Objectif et contexte Git

Ajouter un catalogue de catégories, un sélecteur commun et des suggestions locales, tout en conservant les données historiques. Branche `codex/finance-audit`, commit initial `29eb9472b56d48c77446d0b696392044ec7b034a`, index initial vide. Les fichiers de référence non suivis ont été préservés. Aucun commit, push ou changement de branche.

## Analyse et décisions

Les anciennes catégories étaient des chaînes libres partagées entre opérations, enveloppes et règles récurrentes. Les calculs hebdomadaires utilisaient une égalité textuelle. La décision [017](../decisions/017-finance-categories.md) introduit des identifiants déterministes et une comparaison normalisée, en conservant les lignes historiques. La migration additive v10 crée `finance_categories`. Les catégories proches sont proposées pour choix explicite. La fréquence et la récence des dépenses effectives et encore prévues déterminent les six suggestions.

Les champs de coûts et de stocks des activités ont une signification distincte et restent inchangés. L’export JSON inclut la nouvelle table. Aucun service distant et aucune dépendance nouvelle.

## Fichiers concernés

- `src/modules/finance/domain/categories.ts`, `calculations.ts`, `hooks/useFinanceCategories.ts` et `components/FinanceCategorySelector/`.
- `src/modules/finance/infrastructure/finance-category-service.ts`, `finance-local-service.ts`, `finance-backup-service.ts`.
- Écrans `FinanceOperationsScreen`, `FinanceBudgetsScreen` et `FinanceRecurringScreen`.
- `src/database/schema.ts`, `migrations.ts`, `index.ts` et `src/models/FinanceCategoryModel.ts`.
- Tests `finance-categories`, `finance-category-service`, `finance-schema` et vérificateur `codex/qa/finance-backup-verify.cjs`.
- Documentation Finance, mémoire, état et décision 017.

## Fonctionnement

22 catégories avec icônes et couleurs, six choix immédiats, recherche et création dans une fenêtre, sélection visible et retrait pour les champs facultatifs. Les catégories personnalisées restent disponibles dans les autres formulaires. La modification d’une enveloppe conserve son identité et refuse les collisions ambiguës.

## Vérifications

- Jest Finance `--runInBand` — 8 suites et 36 tests réussis.
- ESLint ciblé — aucune erreur, 47 avertissements, principalement de style dans les fichiers existants.
- ESLint global `--quiet` — 6 erreurs hors Finance dans les composants, le contexte d’authentification, l’environnement et les modèles Notes/Roadmap.
- TypeScript `--noEmit` — 6 erreurs préexistantes dans `src/services/remote-notes-services.ts`.
- Les tests de domaine et de service couvrent le catalogue, le calcul, la normalisation, les collisions et les valeurs historiques.
- Émulateur Android API 37, paquet `com.notemd.dev.categoryqa` créé pour la recette. Les six choix initiaux apparaissent sans historique. Le taxi de 10 000 Ar et l’enveloppe de 30 000 Ar affichent 20 000 Ar restants. Une catégorie personnalisée est retrouvée dans les charges récurrentes après arrêt et relance. La saisie « transport » propose Transport et bloque le doublon.
- Une fixture v9 synthétique a été préparée dans ce seul paquet en conservant des libellés textuels. Après migration, SQLite indique v10 et `integrity_check=ok`. Le compte, la dépense et l’enveloppe restent présents et le calcul affiche encore 20 000 Ar. La correction d’une dépense et la modification de l’enveloppe ont aussi été exécutées.
- L’export Android synthétique passe le vérificateur des références avec 20 tables et une catégorie personnalisée liée à une règle récurrente. Le paquet de recette et le fichier exporté ont été retirés, puis l’émulateur de recette en lecture seule a été arrêté.
- Le build Android complet `:app:assembleDevDebug` a réussi en x86_64 avec la nouvelle architecture désactivée et deux workers Metro. Les métadonnées indiquent `com.notemd.dev`, la signature est valide et le bundle de l’APK correspond au bundle Hermes généré. Les fichiers Gradle temporaires ont été restaurés.
- `git diff --check` réussit.

## Limites et suites

La migration a été testée sur une fixture synthétique préparée à partir du schéma v10. Aucun appareil physique n’a été contrôlé. Des essais sur des historiques plus volumineux permettraient de mesurer le coût du classement et de vérifier la migration à plus grande échelle.
