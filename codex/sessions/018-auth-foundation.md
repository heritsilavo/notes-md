# AUTH-01 — Socle d'authentification et propriété des notes — 14 décembre 2026

Objectif : ajouter une session Supabase facultative et empêcher toute synchronisation distante sans utilisateur authentifié, tout en conservant le mode local.

Contexte Git : branche `develop`, commit initial `3ca0637a` après le merge de la PR #4. Seul `AGENT.md` était non suivi et a été préservé. Aucun test navigateur, émulateur ou autre test manuel n'a été exécuté conformément à la demande de l'utilisateur.

Fichiers ajoutés : `src/services/auth-service.ts`, `src/contexts/AuthContext.tsx`, `supabase/migrations/202612140001_notes_owner_rls.sql`, la décision 006 et cette session.

Fichiers modifiés : `App.tsx`, `RemoteNoteService`, `NoteEditorScreen`, `HomeScreen`, son en-tête, ainsi que le suivi des tâches.

Décisions : la session Supabase est persistée par AsyncStorage, l'interface actuelle reste accessible sans session, et les appels distants retournent une absence de données ou un échec contrôlé lorsqu'aucun utilisateur n'est connecté. Les écritures distantes utilisent exclusivement l'ID de session. La création locale hors connexion utilise un propriétaire vide jusqu'à l'association explicite prévue dans AUTH-02.

Vérifications réalisées : revue du code et `git diff --check` uniquement. L'utilisateur a ensuite appliqué manuellement la migration dans Supabase `dev` ; la capture fournie confirme `Success. No rows returned`. La migration `prod` reste à appliquer. Aucun test navigateur, émulateur ou autre test automatisé n'a été lancé.
