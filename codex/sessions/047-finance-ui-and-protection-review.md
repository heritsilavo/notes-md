# Session 047 — Parcours UI Finance et protection des fichiers

Date : 22 décembre 2026

## Objectif

Vérifier les parcours Finance sur Android sans utiliser l’installation `com.notemd.dev`, contrôler la persistance après redémarrage, puis examiner les règles de protection et sauvegarde des bases Android/iOS.

## Contexte Git

- Branche : `codex/finance-audit`, commit de départ `21b1fde197ced06cc2ef670cc118a1d9aa403faa`.
- Les modifications P1 précédentes et éléments non suivis préexistants ont été préservés ; aucune modification indexée.
- Le suffixe Gradle `.dev.financetest` a été utilisé temporairement pour compiler et installer une variante isolée, puis restauré. Aucun diff ne subsiste dans `android/app/build.gradle`.
- Le package de test a été désinstallé ; l’APK `devDebug` a été recompilé avec l’identifiant normal `com.notemd.dev`.
- Aucun commit ni push effectué.

## Parcours Android exécutés

Installation de test `com.notemd.dev.financetest`, base neuve et montants exclusivement synthétiques :

- L’AppSwitcher ouvre Finance ; le tableau de bord affiche `À renseigner` avant saisie d’un compte.
- Création de deux comptes avec soldes datés de 100 000 Ar et 50 000 Ar ; total affiché : 150 000 Ar.
- Dépense effective de 15 000 Ar : total à 135 000 Ar et dépense hebdomadaire à 15 000 Ar.
- Dépense planifiée de 5 000 Ar : le total reste 135 000 Ar. « Marquer payée » la convertit en une dépense effective ; le total devient 130 000 Ar et le cumul hebdomadaire 20 000 Ar.
- Transfert de 70 000 Ar : total inchangé ; les soldes affichés deviennent 15 000 Ar et 120 000 Ar.
- Enveloppe hebdomadaire de 50 000 Ar : 30 000 Ar restant après 20 000 Ar de dépenses.
- Le cycle de paie affiche le jour 25, un salaire « À renseigner » et aucun encaissement automatique.
- Correction de la dépense à 16 000 Ar avec motif obligatoire, puis annulation : l’historique conserve l’opération marquée annulée. Les totaux sont cohérents (145 000 Ar au global, 5 000 Ar dépensés, 45 000 Ar restant dans l’enveloppe).
- Après arrêt et redémarrage de l’application isolée, comptes, opérations, enveloppe et totaux sont restés présents.
- Package de test désinstallé et captures temporaires supprimées. `com.notemd.dev` est resté installé et actif.

## Protection et sauvegardes — inspection de configuration

- Android : [manifest principal](../../android/app/src/main/AndroidManifest.xml) fixe `android:allowBackup="false"`. Le test a utilisé le stockage interne privé d’un package de test. La documentation Android signale que certains fabricants peuvent encore autoriser un transfert appareil-à-appareil malgré `allowBackup=false`.
- iOS : `src/database/index.ts` nomme la base `notesApp`; le pilote WatermelonDB iOS place un nom simple dans le répertoire `Documents`. `Info.plist` ne fixe pas d’attribut `NSFileProtection` ni d’exclusion de sauvegarde. Selon Apple, la protection par défaut est « Complete until first user authentication » si un code d’accès est configuré ; le répertoire `Documents` est inclus dans les sauvegardes iCloud et ordinateur.
- Notes et Finance partagent ce fichier. Exclure ce fichier des sauvegardes affecterait donc aussi Notes. Le choix est documenté dans la [décision 011](../decisions/011-finance-backup-scope.md).
- Aucun test sur iPhone/iPad n’a été exécuté ; la protection iOS effective n’a pas été mesurée sur appareil.

## Vérifications exécutées

- Build Android `:app:assembleDevDebug -PreactNativeArchitectures=x86_64 -PnewArchEnabled=false` : réussi pour le package isolé, puis réussi une nouvelle fois après restauration de l’identifiant normal.
- Inspection UI Android par capture et arbre d’accessibilité ; vérification des montants affichés et de la persistance après redémarrage.
- `git diff --check` : aucune erreur ; contrôle des espaces finaux dans les documents ajoutés : propre. L’état final est sur `codex/finance-audit`, sans changement indexé. Aucun nouveau test automatisé ajouté.

## Suite

L’utilisateur confirme que Finance suit les sauvegardes iOS système avec Notes ; aucune séparation de base n’est requise pour cette politique. Il indique ensuite n’avoir qu’Android pour le moment ; le contrôle iOS est reporté. La vérification Android est consignée dans la [session 048](048-finance-android-protection-check.md).
