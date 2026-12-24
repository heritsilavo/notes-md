# Session 046 — Migration Finance v6 → v7 sur copie isolée

Date : 22 décembre 2026

## Objectif

Valider le passage de WatermelonDB v6 à v7 avec des notes, une action en attente et une roadmap, sans remplacer ni modifier l’installation `com.notemd.dev` de l’émulateur.

## Contexte Git

- Branche : `codex/finance-audit`, commit de départ `21b1fde197ced06cc2ef670cc118a1d9aa403faa`.
- Changements P1 précédents et éléments non suivis préexistants préservés ; aucune modification indexée avant cette session.
- Le suffixe Android `.dev.migrationtest` a été appliqué temporairement uniquement pour compiler le package isolé, puis restauré. Aucun diff Gradle ne subsiste.
- Aucun commit ni push effectué.

## Procédure et résultat

- Lecture en copie de la base `notesApp.db` v6 présente sur l’émulateur. Aucun contenu de note n’a été affiché dans les logs ou le compte rendu.
- Dans la copie temporaire, suppression des lignes existantes et de `local_storage`, puis insertion de quatre enregistrements synthétiques : une note avec identifiants local/distant distincts, une action `CREATE` en attente, une roadmap et un nœud.
- Vérification préalable de la copie : `PRAGMA user_version = 6`, `integrity_check = ok`, une ligne dans chacune des quatre tables de données testées et aucune table Finance.
- Compilation et installation du package distinct `com.notemd.dev.migrationtest`, copie de la base fixture dans son stockage privé, puis démarrage de l’application pour laisser SQLiteAdapter exécuter la migration réelle.
- Vérification après démarrage : `PRAGMA user_version = 7`, `integrity_check = ok`, six tables Finance présentes et vides. Les lignes synthétiques restent dans `notes`, `waiting_action`, `roadmaps` et `roadmap_nodes`; les deux identifiants de note restent distincts.
- Désinstallation du package de test et suppression des deux dossiers temporaires. Le package `com.notemd.dev` est resté installé et actif ; son fichier de base n’a pas été utilisé comme cible d’écriture.

## Limites et suite

Le test couvre le vrai migrateur Android WatermelonDB et un jeu synthétique réduit. Il ne couvre pas les gros volumes, les cas limites de contenu ni iOS. Les parcours UI Finance et la vérification de la protection système des fichiers/sauvegardes restent ouverts. Le build de test a utilisé JDK 17 et New Architecture désactivée.
