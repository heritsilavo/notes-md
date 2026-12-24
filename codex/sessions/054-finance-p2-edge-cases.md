# Session 054 — Cas limites Finance P2 sur émulateur

Date : 23 décembre 2026

## Objectif

Vérifier la conservation d’une réserve devenue supérieure au solde connu et le rejeu d’une confirmation de paiement déjà effectuée. Corriger et retester tout affichage qui présenterait un montant libre ou financé comme connu à tort.

## Contexte Git

- Branche : `codex/finance-audit`.
- HEAD : `21b1fde197ced06cc2ef670cc118a1d9aa403faa` ; aucun commit ni push.
- Les modifications préexistantes et fichiers non suivis ont été conservés.
- Le `applicationIdSuffix '.dev.p2edgeverify'` et le deuxième appel temporaire à `markPlannedAsPaid` ont servi au paquet isolé, puis ont été retirés. `android/app/build.gradle` ne présente aucun diff et l’écran contient un seul appel de confirmation.
- Le seul changement de code conservé corrige l’affichage et le calcul des réserves non couvertes dans `FinanceOperationsScreen.tsx`.

## Environnement

- Émulateur Android API 37, ABI x86_64.
- APK de test installé sous `com.notemd.dev.p2edgeverify`, base WatermelonDB v8 synthétique. `com.notemd.dev` est resté installé et n’a pas été remplacé.
- Deux comptes avec ouvertures datées de 100 000 Ar chacun : ReserveAccount et PayAccount.
- Objectif EmergencyEdge avec affectation d’ouverture de 80 000 Ar sur ReserveAccount ; dépense prévue de 10 000 Ar sur ReserveAccount et de 15 000 Ar sur PayAccount.

## Réserve devenue non couverte

- Un rapprochement a ramené ReserveAccount de 100 000 Ar à 50 000 Ar. Le service a ajouté un ajustement de diminution de 50 000 Ar.
- Le journal a conservé l’affectation d’ouverture complète de 80 000 Ar ; aucune libération ou réduction silencieuse n’a été créée.
- Avant correction, l’écran Opérations affichait `Libre : -30 000 Ar` et le dialogue de paiement calculait `Libère exactement 40 000 Ar`, même si le paiement était bloqué. Ces valeurs ne respectaient pas l’état métier inconnu.
- Correction : un solde libre n’est calculé que si les affectations sont couvertes. Quand elles dépassent le solde, l’écran affiche `Libre : À renseigner`, n’annonce aucun montant de libération et affiche l’avertissement de régularisation. La confirmation du paiement planifié est désactivée.
- Après reconstruction et réinstallation du paquet isolé sur la même base, ces comportements ont été retestés. Épargne affiche un montant libre total « À renseigner » et `Fonds affectés : à vérifier` sur 80 000 Ar.
- Le paiement prévu de 10 000 Ar sur ReserveAccount n’a créé ni transaction ni libération.

## Rejeu d’un paiement confirmé

- Le paiement prévu de 15 000 Ar sur PayAccount a été confirmé via l’interface.
- Pour le parcours isolé, le gestionnaire a appelé `FinanceLocalService.markPlannedAsPaid` deux fois de suite avec le même identifiant planifié et la même liste de libérations. Le second appel s’est exécuté après le premier et a renvoyé la transaction déjà liée.
- La base contient une seule transaction effective de 15 000 Ar pour ReplayPlanned, une ligne planifiée au statut `paid` liée à cette transaction et un seul événement d’audit `planned-payment`. Aucun doublon n’a été créé.
- `PRAGMA user_version` retourne 8 et `PRAGMA integrity_check` retourne `ok` après arrêt forcé.
- Aucun message AndroidRuntime, ReactNativeJS ou SQLiteLog correspondant à une exception, erreur SQLite ou table manquante n’a été relevé dans les logs capturés.

## Build, restauration et vérifications

- Build des paquets isolés et final : `.\gradlew.bat :app:assembleDevDebug -PreactNativeArchitectures=x86_64 -PnewArchEnabled=false --console=plain --no-daemon`.
- Résultat final : `BUILD SUCCESSFUL`. L’APK normal déclare `com.notemd.dev`. Le paquet `com.notemd.dev.p2edgeverify` et les fichiers de capture/base temporaires ont été supprimés ; seul `com.notemd.dev` reste installé.
- Avertissements du build : métadonnées SDK XML version 4 alors que l’outil comprend jusqu’à 3, configuration du paquet react-native-sqlite-storage et fonctionnalités Gradle dépréciées pour Gradle 9.
- Aucun test automatisé, lint ou typecheck n’a été lancé.
- Les validations Android P2 prévues sont couvertes sur émulateur ; les contrôles iOS et téléphone physique/OEM restent hors périmètre selon le choix de l’utilisateur.
