# AUTH-03 — Stockage sécurisé et empreinte — 15 décembre 2026

Objectif : protéger la session persistée et ajouter un verrou biométrique facultatif sans casser l'usage local hors connexion.

Contexte Git : branche `develop`, commit de départ `828894c`. Le fichier `AGENT.md` non suivi a été préservé. Aucun commit ni push n'a été effectué pendant cette intervention.

Fichiers ajoutés : `src/services/secure-auth-storage.ts`, `src/services/biometric-service.ts`, `src/components/AuthScreen/BiometricLockScreen.tsx`, cette décision et ce compte rendu.

Fichiers modifiés : `package.json`, `yarn.lock`, `src/services/supabase.ts`, `src/contexts/AuthContext.tsx`, `src/components/AuthScreen/AuthScreen.tsx`, `App.tsx`, `codex/tasks/backlog.md`.

Décisions : `react-native-keychain` est utilisé pour le stockage natif de la session et du marqueur biométrique. La migration depuis AsyncStorage est transparente et conserve les sessions existantes. L'activation est optionnelle depuis l'écran Compte. Une session persistée et protégée affiche le verrou biométrique au prochain lancement ; l'usage local et la connexion classique restent disponibles.

Vérifications : `git diff --check` est propre. ESLint ciblé ne signale aucune erreur (avertissements existants). TypeScript retrouve uniquement les cinq erreurs préexistantes dans `remote-notes-services.ts`. La compilation Android locale n'a pas abouti à cause des restrictions d'accès au daemon Kotlin dans `C:\Users\herit\AppData\Local\kotlin\daemon`; aucune configuration Gradle du dépôt n'a été modifiée.

Vérifications restantes : installer un APK compilé avec cette dépendance, activer l'empreinte sur l'émulateur ou un appareil configuré, redémarrer l'application, accepter/refuser le verrou, puis vérifier le retour au mode local après déconnexion.
