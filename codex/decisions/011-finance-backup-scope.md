# Décision 011 — Portée des sauvegardes Finance

Date : 22 décembre 2026
Statut : acceptée pour P1 — Finance suit les sauvegardes système iOS existantes avec Notes

## Constat

Finance et Notes utilisent la même base WatermelonDB `notesApp`. Sur iOS, le pilote natif place cette base dans `Documents`; le projet ne définit pas d’exclusion de sauvegarde ni d’attribut de protection explicite.

Apple indique que la protection par défaut des fichiers est `Complete until first user authentication` lorsqu’un code d’accès est configuré. Apple inclut les fichiers de `Documents` dans les sauvegardes iCloud et ordinateur. Sur Android, le manifeste principal fixe `android:allowBackup="false"`; la documentation Android précise que certains fabricants peuvent néanmoins autoriser des transferts appareil-à-appareil.

## Décision utilisateur

L’utilisateur confirme garder la sauvegarde système iOS avec Notes. Finance reste dans la base partagée `notesApp`, incluse dans les sauvegardes iCloud/ordinateur. Aucune synchronisation Finance Supabase ni séparation de base n’est ajoutée pour ce choix.

La protection iOS effective dépend toujours du code d’accès de l’appareil et n’a pas été mesurée sur un appareil iOS physique.

## Périmètre actuel

L’utilisateur indique n’avoir qu’Android pour le moment. Les contrôles iOS restent documentés pour référence, mais sont reportés hors du périmètre P1 actuel.

## Sources

- [Apple — Using the file system effectively](https://developer.apple.com/documentation/foundation/using-the-file-system-effectively)
- [Apple — Encrypting Your App’s Files](https://developer.apple.com/documentation/uikit/encrypting-your-app-s-files)
- [Android — Back up user data with Auto Backup](https://developer.android.com/identity/data/autobackup)
