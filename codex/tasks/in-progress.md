# Chantiers en cours

## AUTH-01 — Socle session et propriété des notes

- [x] Créer le service de session Supabase persistante.
- [x] Exposer la session dans `AuthProvider`.
- [x] Empêcher les accès distants sans utilisateur authentifié.
- [x] Forcer le propriétaire des insertions distantes depuis la session.
- [x] Ajouter la migration SQL RLS de la table `notes`.
- [x] Conserver la création et la lecture locales sans connexion.
- [x] Appliquer la migration RLS dans Supabase `dev` et vérifier manuellement.
- [ ] Appliquer la même migration RLS dans Supabase `prod` et vérifier manuellement.

La branche feature/roadmap contient le flux des roadmaps. Sa validation en migration et sur appareil reste ouverte. L’état réel des travaux de développement hors dépôt local ne peut pas être déduit de l’audit.
