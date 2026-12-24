# Session 044 — Audit préalable de NoteMD Finance

Date : 22 décembre 2026

## Objectif

Mettre à jour develop comme demandé, ouvrir une branche de travail, puis réaliser l’étape P0 du guide Finance : auditer le dépôt réel et produire l’audit, le plan, le modèle métier et le registre des risques/migrations.

## Contexte Git

- Avant pull : branche develop, HEAD 21b1fde197ced06cc2ef670cc118a1d9aa403faa ; aucun changement suivi indexé ou non indexé.
- Éléments non suivis préexistants préservés : .codex-attachments/, AGENT.md et codex/FINANCE/.
- git pull origin develop : réussi, « Already up to date ».
- Branche de travail créée : codex/finance-audit.
- Commit audité après pull : 21b1fde197ced06cc2ef670cc118a1d9aa403faa.
- Aucun commit ni push effectué.

## Fichiers concernés

- Ajout de codex/FINANCE/01-audit.md.
- Ajout de codex/FINANCE/02-plan.md.
- Ajout de codex/FINANCE/03-domain-model.md.
- Ajout de codex/FINANCE/04-risks-and-migrations.md.
- Mise à jour de codex/PROJECT_STATUS.md pour référencer le résultat P0.

## Décisions et constats

Le registre de modules existant permet d’intégrer Finance sous src/modules/finance sans reconstruire la navigation. La base locale est WatermelonDB/SQLite, schéma v6 ; aucune donnée Finance ou migration Finance n’existe. Les services de synchronisation et RLS observés sont propres aux notes. La protection locale des données financières et la frontière profil local/compte authentifié restent à décider avant P1.

Le code crypto-js.ts journalise actuellement le texte et la clé qu’il traite. Ce risque est signalé sans valeur de secret dans les livrables et sans modification de ce fichier, qui n’est pas dans le périmètre d’un audit.

## Vérifications exécutées

- Lecture des documents de contexte du projet et inspection des sources, migrations, configuration, tests et CI pertinents.
- État Git contrôlé avant pull, après pull, puis après création de branche.
- Aucun test, lint, build ou tsc exécuté : cette étape est un audit documentaire et aucune implémentation n’a été demandée.

## À vérifier ensuite

- Trancher les questions de profil/propriété, protection au repos et périmètre de synchronisation.
- Confirmer les paramètres d’onboarding avant de créer les comptes et soldes d’ouverture.
- Pour P1, concevoir puis tester une migration v6 → v7 additive avec les données existantes préservées.
