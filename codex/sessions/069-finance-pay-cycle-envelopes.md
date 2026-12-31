# 069 — Enveloppes par cycle de paie

## Objectif

Remplacer les enveloppes hebdomadaires par des enveloppes par cycle de paie et revoir en profondeur l’accueil Finance.

## Contexte Git

Branche `develop`, commit `ee79e56`. Modifications locales non commitées des sessions 066 à 068 et `.gitignore` du développeur conservées. Aucun commit.

## Fichiers principaux

- Base : `src/database/{schema,migrations,index}.ts`, `src/models/FinanceCycleBudgetModel.ts`.
- Domaine : `domain/{cycle-budgets,periods,reports,types}.ts`.
- Services : `finance-local-service.ts`, `finance-category-service.ts`, `finance-backup-service.ts`.
- Composants : `CycleNavigator`, `CycleSummaryCard`, `EnvelopeProgress`, graphiques.
- Écrans : Enveloppes, Accueil, Analyses, Opérations, Paramètres, Plus ; navigation Finance.
- Tests et `codex/qa/finance-backup-verify.cjs` (tables `finance_cycle_budgets` et `finance_categories` ajoutées).

Décision : [021](../decisions/021-finance-pay-cycle-envelopes.md).

## Vérifications exécutées

- Jest complet : 16 suites, 76 tests réussis.
- TypeScript : uniquement les six erreurs antérieures de `remote-notes-services.ts`.
- ESLint (Finance, app, database, tests Finance) : 0 erreur, 49 avertissements.
- Migration sur émulateur : base de test ramenée en v10 avec une enveloppe hebdomadaire, puis relance. Schéma v11, intégrité SQLite correcte, 1 compte, 4 opérations et l’enveloppe hebdomadaire conservés.
- Parcours sur émulateur : création depuis une dépense sans enveloppe, dépassement signalé (72 000 Ar sur 70 000 Ar), reprise vers le cycle suivant, suppression, solde de compte après dépense (440 000 Ar), analyses du cycle.

## Régression corrigée

`App.test.tsx` et `RoadmapInteractions.test.js` échouaient depuis la session 066 (import d’AsyncStorage sans mock), non détecté car seuls les tests Finance étaient lancés. Le mock officiel du paquet a été ajouté aux deux suites.

## Reste à vérifier

- Export JSON avec la nouvelle table sur appareil.
- Changement du jour de paie depuis les Paramètres sur émulateur (couvert par les tests du domaine).
- iOS et plusieurs cycles de données réelles.
- Les opérations saisies avant l’heure du solde d’ouverture, le même jour, restent ignorées dans le solde.
