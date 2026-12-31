# 071 — Retrait des logs sensibles

## Objectif

Ne plus écrire la clé de chiffrement ni le contenu des notes dans les logs.

## Contexte

Branche `fix/crypto-log-leak`, créée depuis `develop` au commit `ae33cd4`.

## Changements

- `src/services/crypto-js.ts` : retrait des logs du texte en clair et de `CRYPTO_JS_KEY`.
- `src/hooks/homescreens/hooks.ts` et `NoteEditorScreen.tsx` : retrait de quatre logs qui écrivaient des notes complètes.

Le chiffrement, le format des données et la synchronisation ne changent pas.

## Vérifications

- Jest : 16 suites, 76 tests passés.
- ESLint sur les trois fichiers : 0 erreur.
- TypeScript : uniquement les six erreurs déjà connues de `remote-notes-services.ts`.
- Non testé : synchronisation réelle avec Supabase.

## Reste à décider

- Les APK UAT publiés jusqu’au build 57 contiennent ces logs.
- `CRYPTO_JS_KEY` est intégrée au JavaScript de chaque APK, et la CI utilise le même secret pour dev, uat et prod. Retirer les logs ne suffit donc pas à la protéger.
- Changer la clé demande de rechiffrer les notes distantes existantes. Ce travail n’est pas commencé.
