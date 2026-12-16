# 008 — Propriété, copie et mode hors connexion des notes

Décision mise à jour le 16 décembre 2026 : une note envoyée à un autre compte est clonée côté serveur avec de nouveaux identifiants et le `user_id` du destinataire. Le destinataire devient propriétaire de cette copie indépendante. L'original reste chez l'expéditeur et n'est jamais accessible au destinataire. Les relations `parents`/`enfants` sont vidées pour éviter de relier la copie à des notes de l'expéditeur ; le contenu, le titre, les catégories et les autres attributs sont copiés.

L'action unique de l'interface est **Envoyer une copie**. Le serveur vérifie l'existence du compte à partir de son adresse e-mail, refuse l'envoi à soi-même et ne permet l'opération qu'au propriétaire connecté. Les anciennes fonctions de partage et de transfert sont supprimées. La table historique `note_shares` et ses lignes restent présentes pour éviter une suppression de données, mais les permissions SQL sont révoquées et aucune politique de notes ne la consulte.

L'action apparaît dans les deux vues seulement lorsqu'une session est ouverte, que la note est synchronisée et qu'Internet est disponible. Une note locale reste utilisable hors session, mais ne peut pas être envoyée en ligne sans identité de propriétaire.

Les lectures, créations, modifications et suppressions distantes sont limitées par RLS au propriétaire courant. Une copie envoyée apparaît au destinataire lors de sa prochaine récupération en ligne ; l'expéditeur ne reçoit aucune mise à jour ni accès au clone après l'envoi.

Tous les appels distants sont refusés lorsque le réseau Internet ou la session ne sont pas disponibles. Les actions locales restent dans la file et ne sont supprimées qu'après confirmation d'une écriture distante réussie.

À la déconnexion explicite, les notes distantes synchronisées en cache pour le compte courant sont supprimées de WatermelonDB. Les notes non synchronisées et les actions en attente sont préservées pour éviter de perdre le travail hors ligne ; les actions sont filtrées par propriétaire et ne sont pas appliquées avec le compte d'un autre utilisateur. La récupération de notes en ligne n'est proposée que si un compte est connecté et que l'accès Internet est disponible.

La migration `202612150001_note_sharing.sql` a été appliquée dans `dev`, mais son modèle de droits est remplacé par `202612160001_note_copy_to_user.sql`. L'utilisateur confirme que la migration finale et l'envoi de copie ont été validés en dev, UAT et prod. La migration finale conserve les anciennes lignes `note_shares`, mais révoque les permissions client et retire les fonctions de partage/transfert ; ne pas réappliquer l'ancienne migration de partage. Le nettoyage à la déconnexion et l'affichage du menu selon session/réseau ont été vérifiés par l'assistant sur l'émulateur dev. Voir la [session 030](../sessions/030-production-validation.md).
