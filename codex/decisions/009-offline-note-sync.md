# 009 — Écritures et rejeu hors connexion des notes

Décision du 17 décembre 2026.

Les créations, modifications et suppressions sont d’abord enregistrées dans WatermelonDB. La mutation locale et son action de synchronisation correspondante sont écrites dans le même `database.write`, afin qu’un arrêt entre ces deux opérations ne perde pas l’intention de synchronisation.

Une action n’est rejouée que si une session active correspond exactement au propriétaire présent dans ses instantanés et si Internet est disponible. Les actions sans propriétaire ou attribuées à un autre compte restent en attente et ne sont ni comptées ni envoyées sous le compte courant. Les notes locales non synchronisées restent utilisables sans session ; une note attribuée à un autre compte est masquée après connexion. Les notes locales sans propriétaire sont réassociées explicitement au compte choisi ; leurs anciens instantanés de file sont remplacés par une création avec un nouvel identifiant distant.

Les créations réutilisent le même `supabase_id` à chaque tentative. Le rejeu vérifie d’abord cet identifiant avant de créer, ce qui rend une réponse distante perdue réessayable. Les actions ne sont retirées qu’après confirmation distante et mise à jour locale. Les modifications plus récentes restent en attente même si une modification précédente a été envoyée.

La suppression remplace les actions précédentes de la note par une seule suppression idempotente et masque immédiatement la note localement. Un échec distant laisse l’action en file. Le mode sans session conserve les notes réellement locales mais n’envoie aucune action.

La validation Android sur émulateur et les essais de panne/réseau sont manuels et restent à faire par Tsilavo. Le typage global conserve les erreurs Supabase préexistantes dans `remote-notes-services.ts`.
