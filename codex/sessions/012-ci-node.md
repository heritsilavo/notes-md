# Compatibilité Node de la CI — 13 décembre 2026

Objectif : faire avancer le build de la PR #4 après l’échec de l’installation Yarn.

Contexte Git : branche `feature/roadmap`, commit initial `42cef61`, index vide. Le fichier vide non suivi `AGENT.md` a été préservé.

Fichiers concernés : `.github/workflows/build.yml`, `package.json`, `codex/PROJECT_STATUS.md` et ce compte rendu.

Résultat observé sur GitHub Actions : la première exécution de la PR #4 a échoué à `yarn install --frozen-lockfile` avant les builds Android. `@supabase/supabase-js@2.120.0`, résolu par `yarn.lock`, demande Node >=22 ; le workflow utilisait Node 18.18.0. Le workflow utilise maintenant Node 22 et le champ `engines.node` annonce >=22. Aucune dépendance n’a été ajoutée ni mise à jour.

Vérifications restantes : installation Yarn et build UAT/prod dans la nouvelle exécution CI, signature Android de production et publication de l’APK. Les échecs globaux Jest/TypeScript restent ceux de la session 010.
