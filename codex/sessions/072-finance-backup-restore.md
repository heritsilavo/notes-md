# 072 — Restauration d’une sauvegarde Finance

## Objectif

Pouvoir recharger dans l’application un fichier JSON exporté depuis Finance.

## Contexte

Branche `feature/finance-backup-restore`, créée depuis `develop` au commit `ae33cd4`. La session 071 (logs sensibles) est sur une branche séparée, `fix/crypto-log-leak`.

## Changements

- `FinanceBackupExportModule.kt` : méthode `openJson`, qui ouvre le sélecteur Android et rend le texte du fichier.
- `finance-backup-format.ts` (nouveau) : liste des tables et validation complète du fichier.
- `finance-backup-service.ts` : `pickBackup` et `restoreBackup`.
- Paramètres Finance : bouton « Restaurer une sauvegarde » et fenêtre de confirmation.

Choix détaillés dans la [décision 022](../decisions/022-finance-backup-restore.md).

## Vérifications

- Jest : 17 suites, 91 tests, dont 15 nouveaux.
- ESLint : 0 erreur. TypeScript : uniquement les six erreurs connues de `remote-notes-services.ts`.
- Build `devDebug` x86_64 réussi (New Architecture désactivée).
- Émulateur Android API 37, avec un export v11 de 21 tables :
  - fichier étranger et fichier abîmé refusés, base inchangée ;
  - annulation à la confirmation, base inchangée ;
  - restauration comparée table par table avec le fichier : identique, y compris une seconde fois avec les mêmes identifiants ;
  - Accueil, Opérations, Enveloppes et Épargne affichent les données restaurées ;
  - données identiques après redémarrage, `integrity_check` correct.
- La base de l’émulateur a été remise dans son état initial et les fichiers de test retirés.

La dernière ligne de la fenêtre de confirmation demande un défilement ; l’avertissement est visible en entier.

## Non couvert

- Téléphone réel, build release, iOS.
- Sauvegarde v9 ou v10 réelle (cas v9 couvert par Jest).
- Émulateur sans aucune note : la conservation des notes est vérifiée par Jest seulement.
- Échec d’écriture pendant la restauration (disque plein, par exemple).
