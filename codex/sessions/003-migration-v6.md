# 9 décembre 2026 — Migration SQLite v5 vers v6

Branche feature/roadmap, 3c965be. Index et fichiers suivis initialement propres, AGENT.md, AGENTS.md et codex/ non suivis préservés.

Ajout de src/database/migrations.ts et branchement dans src/database/index.ts. Voir la [décision](../decisions/001-migration-v6.md) et PROJECT_STATUS.md. Navigation inchangée.

Test réussi avec `node scripts/check-migration-v6.cjs` sous Node 26.14, historique Git c598c88 requis. Le script génère le SQL WatermelonDB sur une base temporaire, compare tables et index à une installation neuve, vérifie les données et la file après réouverture ainsi que les écritures Roadmap. Le script pilote lui-même user_version. Aucun accès aux données personnelles.

TypeScript sans émission échoue sur les cinq diagnostics connus de remote-notes-services.ts (44, 101, 154, 178, 243). git diff --check réussi. Restent le build et la mise à niveau native sur une installation Android v5 de test. Jest non relancé.
