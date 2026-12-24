# Session 048 — Protection Finance sur Android

Date : 22 décembre 2026

## Objectif

Après que l’utilisateur a limité le périmètre courant à Android, vérifier le chiffrement appareil, le sandbox et le réglage de sauvegarde du build Finance sans installer sur l’application existante.

## Contexte Git

- Branche : `codex/finance-audit`, commit de départ `21b1fde197ced06cc2ef670cc118a1d9aa403faa`.
- Changements P1 précédents préservés. Aucun changement indexé avant cette session.
- L’APK de sortie reste le variant normal `com.notemd.dev`; aucune installation ou mise à jour de l’application principale n’a eu lieu.
- Aucun commit ni push effectué.

## Vérifications Android

- `adb devices -l` : seul l’émulateur `emulator-5554` est connecté, Android API 37.
- Propriétés système de l’émulateur : `ro.crypto.state=encrypted`, `ro.crypto.type=file`.
- Le répertoire privé `/data/user/0/com.notemd.dev` est en mode `0700`; `notesApp.db` est en mode `0600`. Seules les métadonnées et permissions ont été lues, aucun contenu de base.
- `aapt dump xmltree` sur `app-dev-debug.apk` confirme que le manifeste compilé contient `android:allowBackup=false`.
- Aucun téléphone Android physique n’est connecté ; les résultats d’état de chiffrement et de permissions concernent l’émulateur.
- L’utilisateur a demandé de reporter iOS, n’ayant qu’Android pour le moment. La décision iOS sur les sauvegardes reste documentée, mais sa vérification ne bloque pas le P1 Android.

## Vérifications exécutées

- Lecture du manifeste de l’APK construit et de la sortie de build : package `com.notemd.dev`.
- Inspection ADB en lecture seule des propriétés système et métadonnées du fichier.
- `git diff --check` : aucune erreur ; modifications non indexées, aucun commit/push.

## Suite

Les parcours UI, la migration et ces contrôles système sont vérifiés sur l’émulateur Android. Une vérification sur le téléphone physique de l’utilisateur reste utile pour contrôler les politiques du fabricant, notamment le transfert appareil-à-appareil, si ce comportement doit être exclu.
