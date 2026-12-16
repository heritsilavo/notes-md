# Session 029 — Nettoyage du cache à la déconnexion

## Objectif

Supprimer du stockage local les notes distantes synchronisées à la fermeture de session et masquer la récupération en ligne quand l'utilisateur est déconnecté ou hors connexion.

## Contexte Git

- Branche : `develop`
- Commit de départ : `47cb6b4 fix(notes): expose copy delivery errors`
- Le fichier local non suivi `AGENT.md` est préservé.

## Modifications

- `WatermelonNoteService.clearSyncedForUser` supprime les copies distantes synchronisées du propriétaire qui se déconnecte et retire les références parents/enfants vers ces lignes. Les notes non synchronisées restent sur l'appareil.
- `AuthContext.signOut` effectue ce nettoyage avant de fermer la session. En cas d'échec du nettoyage, la déconnexion n'est pas finalisée.
- Les actions en attente restent préservées. Leur comptage, rejeu, affichage et suppression sont limités au propriétaire courant (plus les actions sans propriétaire) pour ne pas les rejouer sous un autre compte.
- Le menu de récupération distante n'est rendu que lorsque session et accès Internet sont disponibles ; le handler vérifie également cet état.
- Le message de compte indique que le cache distant a été retiré, tout en gardant le mode local.

## Vérifications

- Relecture des flux d'authentification, du filtrage des notes locales et du format des snapshots de la file d'attente.
- `git diff --check` : propre.
- Aucun test automatisé, build, navigateur ou émulateur n'a été lancé.

## À vérifier

- Déconnexion avec un cache synchronisé et une note locale non synchronisée : le cache du compte disparaît et la note locale reste.
- Avec deux comptes, les actions en attente de l'un ne sont ni visibles ni appliquées par l'autre.
- Le menu de récupération distante est absent sans session ou sans accès Internet et revient quand les deux sont disponibles.
