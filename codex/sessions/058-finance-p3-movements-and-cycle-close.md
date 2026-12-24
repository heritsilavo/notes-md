# Session 058 — validation P3 des mouvements et clôture de cycle

Date : 23 décembre 2026

## Objectif

Valider sur émulateur Android isolé les mouvements de mortalité et correction d’effectif, les ajustements de stock, les refus de sorties excessives, la clôture d’un cycle et la persistance après redémarrage.

## Contexte Git

- Branche : `codex/finance-audit`.
- HEAD au début et à la fin : `21b1fde197ced06cc2ef670cc118a1d9aa403faa`.
- Le workspace contenait déjà des modifications Finance P1/P2/P3, la session 057 et des fichiers non suivis. Aucun changement n’était indexé. Ces fichiers ont été préservés ; aucun commit ou push n’a été effectué.

## Scénario synthétique

- Build `devDebug` temporaire avec suffixe `com.notemd.dev.p3verify`; `build.gradle` a été restauré et vérifié octet pour octet.
- Activité « P3 test », cycle « P3 cycle », effectif d’ouverture de 20 poulets.
- Mortalité de 2 avec motif, puis correction justifiée de −1 : l’écran affiche 17 poulets restants et 2 morts, soit 10,0 %.
- Article « Aliment test » en kg : ouverture 10 kg / 50 000 Ar ; correction de sortie de 2 kg, puis entrée corrigée de 1 kg pour 8 000 Ar. L’écran affiche 9 kg / 48 000 Ar.
- Tentative de sortie de stock de 10 kg refusée avec le message « Cette sortie ferait passer la quantité de stock sous zéro. ». Le stock reste à 9 kg / 48 000 Ar.
- Tentative de correction d’effectif négative de 99 refusée avec « Ce mouvement ferait passer l’effectif restant sous zéro. ». L’effectif reste à 17.
- Le cycle est clôturé ; l’écran affiche « clos » et un résultat de 0 Ar confirmé.

## Vérifications exécutées et résultats

- Build APK isolé `:app:assembleDevDebug -PreactNativeArchitectures=x86_64 -PnewArchEnabled=false` : réussite.
- Après redémarrage et retour à l’écran P3, le cycle reste clos, l’effectif reste à 17 et le stock reste à 9 kg / 48 000 Ar.
- Lecture de SQLite avec le WAL : `PRAGMA user_version=9`, `PRAGMA integrity_check=ok`; le cycle a un statut `closed` et une date de clôture. Trois mouvements d’effectif (ouverture, mortalité, correction) et trois mouvements de stock (ouverture, sortie, entrée) sont enregistrés. Les deux sorties excessives refusées ne figurent pas dans les tables.
- Aucun `FATAL EXCEPTION`, `SQLiteException` ou erreur de table manquante n’a été trouvé dans le journal lu après les parcours.
- `com.notemd.dev.p3verify` a été désinstallé. `com.notemd.dev` est resté installé et n’a pas été remplacé.
- Build standard `:app:assembleDevDebug -PreactNativeArchitectures=x86_64 -PnewArchEnabled=false` : réussite ; `output-metadata.json` indique `applicationId=com.notemd.dev`, `variantName=devDebug`.
- `git diff --check` : réussite. Aucun test automatisé, lint ou typecheck n’a été relancé.

## Vérifications restantes

- La validation manuelle P3 Android demandée est terminée sur émulateur. La vérification iOS reste reportée conformément au périmètre choisi par l’utilisateur.
