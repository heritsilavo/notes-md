# 006 — Authentification facultative et propriété des notes

Décision du 14 décembre 2026 : l'application reste utilisable sans compte et sans réseau. La synchronisation distante est autorisée uniquement lorsqu'une session Supabase valide existe et que le réseau est disponible.

Le propriétaire distant est toujours l'utilisateur de la session courante. Les champs `user_id` fournis par les écrans sont ignorés lors d'une insertion distante. Les lectures, modifications et suppressions distantes filtrent également par cet identifiant.

Les anciennes notes locales sans propriétaire ne sont pas envoyées automatiquement. Une tâche ultérieure ajoutera une action explicite d'association au compte connecté. Les roadmaps restent locales et ne sont pas concernées par cette première étape.

La table Supabase `notes` doit activer RLS avec des politiques basées sur `auth.uid()::text`. Le script est fourni dans `supabase/migrations/202612140001_notes_owner_rls.sql` et doit être appliqué manuellement dans Supabase.

La session est persistée par le client Supabase dans AsyncStorage pour préparer l'écran de connexion et le verrou biométrique. L'empreinte digitale n'est pas activée dans AUTH-01 ; elle sera ajoutée avec un stockage sécurisé natif dans AUTH-03.
