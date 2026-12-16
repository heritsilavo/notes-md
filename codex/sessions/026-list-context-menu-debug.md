# Session 026 — Menu contextuel en vue liste et partage conditionnel

## Objectif

Afficher le bouton trois points et le menu contextuel en vue liste, puis retirer l'action de partage lorsque le compte n'est pas connecté ou que la note/réseau ne permet pas un partage distant.

## Contexte Git

- Branche : `develop`
- Commit de départ : `828894c docs(auth): record emulator validation`
- Modifications locales précédentes préservées.
- Aucun commit ni push effectué.

## Modifications

- `NoteTreeItem` affiche maintenant ⋯ et ouvre les modals partagés d'édition, suppression et partage/transfert.
- Une note synchronisée supprimée hors connexion passe dans la file locale de suppressions.
- Les vues liste et cartes calculent la disponibilité du partage à partir de la session, du `supabase_id`, de l'état synchronisé et de l'accès Internet.
- Mise à jour de la décision AUTH-04 et de l'état du projet.

## Vérifications

- `:app:assembleDevDebug` a réussi avec le script local `reuse-native.gradle`, qui réutilise les bibliothèques C++ précompilées. Une recompilation native complète n'a pas été tentée dans cette session.
- APK installé avec `adb install -r`; l'application a été lancée au premier plan.
- L'émulateur était hors session. En vue liste, les trois points étaient présents; leur menu affichait Éditer, Supprimer et Annuler sans l'action de partage.
- En vue cartes, le menu affichait également Éditer, Supprimer et Annuler sans l'action de partage.
- Aucun crash de démarrage observé.
- `git diff --check` : aucune erreur.

## À vérifier

- Refaire le contrôle après connexion et avec Internet afin de confirmer que le partage réapparaît seulement pour une note déjà synchronisée.
- Les opérations de suppression différée de la vue liste n'ont pas été rejouées sur l'émulateur.
