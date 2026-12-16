# Backlog proposé

## Authentification et propriété des notes

1. [Validé dev/UAT/prod selon confirmation utilisateur] Ajouter le socle de session Supabase, le mode local sans connexion et le filtrage propriétaire des accès distants.
2. [En cours dev] Ajouter l’écran connexion/inscription et l’action explicite d’association des anciennes notes locales.
3. [Empreinte confirmée en prod ; repli mot de passe corrigé, validation Android à faire] Ajouter le stockage Keychain de session et le verrou biométrique.
4. [Envoi de copie validé dev/UAT/prod selon confirmation utilisateur ; déconnexion/menu vérifiés sur émulateur dev] Notes : copie indépendante et propriété par compte ; nettoyage du cache distant à la déconnexion ; récupération distante uniquement connecté/en ligne. Migration `202612160001_note_copy_to_user.sql` appliquée selon confirmation utilisateur.
5. Préparer puis appliquer la synchronisation distante des roadmaps avec propriété utilisateur.

1. Stabiliser le build Windows avec les versions CI et valider devDebug, UAT et prod APK/AAB.
2. Sécuriser les écritures et le rejeu (NMD-01, NMD-02, NMD-03, NMD-05) et qualifier l’accès distant (NMD-06).
3. Valider la migration v5→v6, le rapprochement par identifiant et les conditions de nettoyage (NMD-04, NMD-07, NMD-08).
4. Réduire les mappings dupliqués et clarifier contrats d’erreur et types de navigation.
5. Profiler les lectures et la grille avec des données représentatives (NMD-10, NMD-11).
6. Extraire progressivement les Context et l’orchestration de synchronisation après stabilisation des tests.
7. Tester les releases signées, l’isolation Supabase, les mises à niveau, les parcours Android/iOS et les protections CI.
