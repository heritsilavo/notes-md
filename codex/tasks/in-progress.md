# Chantiers en cours

## Architecture modulaire et refactorisation

Plan suivi sur `feature/refactorisation` : [plan de refactorisation modulaire](../plans/feature-refactorisation.md). Le runtime et le registre Notes/Roadmaps sont séparés, les écrans ont été rangés par module, et les transformations Markdown ainsi que le formulaire d’étape Roadmap ont été extraits. Les services de données restent intacts pour préserver les écritures hors ligne. Suite Jest verte; six erreurs TypeScript préexistantes dans `remote-notes-services.ts`; build Android en vérification. Voir le compte rendu [039](../sessions/039-modular-refactor.md).

Mise à jour suivante : `NotesList` est maintenant décomposé en contrôles, préférences persistées, tri et rendu. Jest passe (5 suites, 21 tests), ESLint ciblé passe; les six erreurs TypeScript restent cantonnées à Supabase. Voir la [session 040](../sessions/040-notes-list-extraction.md).

Étape suivante effectuée : l’écran Waiting Actions est décomposé en orchestrateur, carte et dialogues; tests de présentation ajoutés. Jest : 6 suites et 25 tests réussis. Voir la [session 041](../sessions/041-waiting-actions-extraction.md).

## AUTH-01 — Socle session et propriété des notes

- [x] Créer le service de session Supabase persistante.
- [x] Exposer la session dans `AuthProvider`.
- [x] Empêcher les accès distants sans utilisateur authentifié.
- [x] Forcer le propriétaire des insertions distantes depuis la session.
- [x] Ajouter la migration SQL RLS de la table `notes`.
- [x] Conserver la création et la lecture locales sans connexion.
- [x] Appliquer la migration RLS dans Supabase `dev` et vérifier manuellement.
- [ ] Appliquer la même migration RLS dans Supabase `prod` et vérifier manuellement.

## AUTH-02 — Connexion et association volontaire des notes locales

- [x] Ajouter l’écran connexion/inscription accessible depuis l’application.
- [x] Ajouter la déconnexion sans supprimer les données locales.
- [x] Compter les notes locales sans propriétaire.
- [x] Associer volontairement ces notes au compte courant.
- [x] Marquer les notes associées comme nouvelles notes à synchroniser.
- [~] Valider manuellement les parcours sur Supabase `dev` : écran et validation locale vérifiés sur émulateur ; connexion réelle et association à vérifier avec un compte `dev`.

La branche feature/roadmap contient le flux des roadmaps. Sa validation en migration et sur appareil reste ouverte. L’état réel des travaux de développement hors dépôt local ne peut pas être déduit de l’audit.
