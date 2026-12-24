# Décision 010 — Profil Finance local unique

Date : 22 décembre 2026
Statut : retenue pour P1

## Décision

Finance utilise un profil local unique, séparé du compte Supabase de Notes. Les données et opérations Finance restent sur l’appareil ; aucune synchronisation Finance vers Supabase n’est incluse dans P1. L’utilisateur a retenu la protection système de l’appareil.

## Conséquences

- Les modèles et services Finance n’ajoutent pas de `user_id` Supabase et ne passent pas par la file de synchronisation des notes.
- La migration locale v7 ajoute uniquement des tables Finance à WatermelonDB. Aucun compte, solde, budget ou mouvement d’exemple n’est créé.
- Un profil unique implique qu’un appareil partagé ne fournit pas de séparation Finance entre plusieurs utilisateurs.
- Pour le périmètre Android P1, l’APK contient `allowBackup=false` ; l’émulateur API 37 indique le chiffrement fichier du système, avec le répertoire privé Finance/Notes en `0700` et la base en `0600`. L’utilisateur accepte ce contrôle sur émulateur comme suffisant pour P1 ; les vérifications sur téléphone physique, transferts OEM et iOS sont reportées. Détails : [sessions 048](../sessions/048-finance-android-protection-check.md) et [049](../sessions/049-finance-emulator-accepted.md). Le verrou biométrique de l’interface ne suffit pas à établir la protection du fichier.
- Toute synchronisation ou prise en charge de plusieurs profils demande une décision distincte et un modèle de propriété/restauration propre à Finance.
- La portée des sauvegardes système est documentée séparément dans la [décision 011](011-finance-backup-scope.md), car iOS sauvegarde actuellement la base partagée Notes/Finance.
