# AUTH-02 — Connexion et association des notes locales — 14 décembre 2026

Objectif : fournir le premier parcours utilisateur d'authentification sur `dev` et permettre d'associer volontairement les anciennes notes locales au compte connecté.

Contexte Git : branche `develop`, commit initial `be406fe`, index vide ; seul `AGENT.md` est non suivi et a été préservé. La RLS Supabase est appliquée uniquement sur `dev`.

Fichiers ajoutés : `src/components/AuthScreen/AuthScreen.tsx` et ce compte rendu.

Fichiers modifiés : `App.tsx`, les types de navigation, `HomeScreenHeader`, `WatermelonNoteService` et les suivis de tâches.

Fonctionnement : le menu de l'accueil ouvre l'écran Compte. L'écran propose connexion, création de compte et déconnexion. Sans session, l'usage local reste inchangé. Avec une session, le nombre de notes sans propriétaire est affiché ; l'utilisateur peut lancer « Associer mes notes locales ». Chaque note associée reçoit l'ID du compte, perd son ancien identifiant distant, repasse en statut `created` et sera resynchronisée comme une nouvelle note. Aucun contenu local n'est supprimé.

Vérifications réalisées : revue du code et `git diff --check` uniquement. Aucun test navigateur, émulateur ou test automatisé n'a été lancé. La validation manuelle sur Supabase `dev` reste nécessaire avant AUTH-03 et le passage UAT.
