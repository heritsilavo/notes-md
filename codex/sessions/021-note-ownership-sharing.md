# Notes — propriété, partage et hors connexion — 15 décembre 2026

Objectif : limiter la récupération distante aux notes accessibles au compte connecté, masquer les copies distantes hors session, ajouter le partage/transfert de propriété et empêcher les synchronisations sans réseau.

Contexte Git : branche `develop`, modifications locales AUTH-03 déjà présentes et préservées. Aucun commit ni push effectué.

Fichiers ajoutés : `supabase/migrations/202612150001_note_sharing.sql`, `src/components/HomeScreen/NotesList/NoteItem/Modals/ShareNoteModal.tsx`, cette décision et ce compte rendu.

Fichiers modifiés : `src/services/remote-notes-services.ts`, `src/services/supabase.ts`, `src/hooks/homescreens/hooks.ts`, `src/components/HomeScreen/HomeScreen.tsx`, `src/components/HomeScreen/NotesList/NoteItem/NoteItem.tsx`, `src/components/HomeScreen/NotesList/NoteItem/Modals/ContextualMenuModal.tsx`, `src/services/watermelon-waiting-action-service.ts`, `codex/tasks/backlog.md`.

Décisions : le filtrage des notes en ligne reste côté RLS et côté service. Les notes récupérées dans le cache local sont rattachées à l'utilisateur courant. Le bouton de récupération exige une session et une connexion. Les opérations de file vérifient le réseau, la session et le résultat distant avant de marquer une note comme synchronisée. Le menu contextuel propose partage en lecture, partage en modification et transfert de propriété pour les notes synchronisées.

Vérifications : `git diff --check` est propre. TypeScript retrouve uniquement les cinq erreurs préexistantes dans `remote-notes-services.ts` (types Supabase existants). La migration SQL n'a pas encore été exécutée dans Supabase dev. Aucun test navigateur, UAT ou prod n'a été lancé.

Vérifications restantes : appliquer la migration en dev, créer deux comptes de test, vérifier lecture/édition/transfert, puis parcourir création, édition, suppression, récupération, file hors ligne et déconnexion avant de passer à UAT.
