# Session 025 — Masquer le partage hors session

## Objectif

Retirer l'action « Partager / propriété » du menu contextuel quand aucun compte n'est connecté.

## Contexte Git

- Branche : `develop`
- Commit courant au début : `828894c docs(auth): record emulator validation`
- Les changements locaux AUTH et notes déjà présents ont été conservés.
- Aucun commit ni push effectué.

## Modification

`NoteItem` transmet désormais `canShare={!!user}` au menu contextuel. `ContextualMenuModal` n'affiche le bouton de partage/propriété que lorsque cette valeur est vraie. Les actions Éditer, Supprimer et Annuler restent disponibles hors session. Le garde existant dans les gestionnaires de partage continue de protéger l'appel distant.

## Vérifications

- `git diff --check` : exécuté après modification.
- Aucun test, build ou contrôle émulateur exécuté.

## À vérifier

- Confirmer visuellement sur dev que l'action est cachée hors session et visible après connexion.
