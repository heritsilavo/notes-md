# Session 031 — Repli mot de passe du verrou biométrique

## Objectif

Corriger le bouton « Utiliser le mot de passe », qui déconnectait l'utilisateur sans lui demander son mot de passe.

## Contexte Git

- Branche : `develop`
- Commit de départ : `1304aab docs: record production auth validation`
- Le fichier local non suivi `AGENT.md` est préservé.

## Cause

`BiometricLockScreen.usePassword` appelait directement `signOut()`. Cette méthode purge le cache de notes synchronisées du compte puis ferme la session Supabase ; elle ne lançait aucune saisie de mot de passe.

## Modifications

- Ajout d'un formulaire mot de passe dans l'écran verrouillé.
- `AuthContext.authenticateWithPassword` vérifie le mot de passe avec l'adresse e-mail de la session courante, vérifie que le compte retourné correspond au compte verrouillé, puis enlève le verrou.
- Un mot de passe erroné laisse le verrou actif. Le mot de passe saisi n'est pas conservé après la tentative.
- Le bouton de repli ne déconnecte plus et ne purge plus les notes locales.
- La réauthentification Supabase par mot de passe nécessite un accès Internet ; le déverrouillage biométrique reste disponible hors ligne.

## Vérifications

- Relecture du flux de verrouillage, de `AuthContext`, du service d'authentification et du nettoyage déclenché par une vraie déconnexion.
- `git diff --check` : propre.
- Aucun test automatisé, build, navigateur ou émulateur n'a été lancé dans cette session.

## Confirmation ultérieure

Après cette session, l'utilisateur a confirmé que le correctif a été déployé et validé en UAT et en production. Cette confirmation n'a pas été reproduite par l'assistant sur ces environnements.

La préparation de la plateforme iOS reste à vérifier.
