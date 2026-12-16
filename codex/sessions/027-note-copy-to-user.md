# Session 027 — Envoi d'une copie indépendante à un utilisateur

## Objectif

Remplacer l'accès partagé en lecture/modification et le transfert de propriété par une action unique qui crée une copie appartenant au compte destinataire. Le propriétaire conserve son original.

## Contexte Git

- Branche : `develop`
- Commit de départ : `828894c8af7525edf07b8c727077e689ceb61a47`
- Plusieurs changements locaux préexistants ont été préservés.
- À la demande persistante de Tsilavo, les changements locaux de cette étape seront commités puis poussés sur `develop`.

## Modifications

- Ajout de `supabase/migrations/202612160001_note_copy_to_user.sql` : vérifie la session, le propriétaire de l'original et l'existence du compte par e-mail ; crée une note avec nouveaux identifiants et propriétaire destinataire ; retire les anciennes fonctions de partage/transfert et restaure des politiques RLS propriétaire uniquement. Les anciennes lignes `note_shares` ne sont pas supprimées, mais la table est inaccessible aux rôles client.
- Remplacement des méthodes de partage/transfert dans le service distant et le contrat Supabase par `copy_note_to_user`.
- Remplacement des choix lecture/modification/transfert dans la fenêtre personnalisée par « Envoyer une copie », avec explication que l'original reste inchangé.
- Application à la vue cartes et à la vue liste. Le client ne supprime et ne modifie plus la note source après l'envoi.
- Mise à jour des documents AUTH-04 et du backlog.

## Vérifications

- Relecture des contrats NoteDTO, des accès distants, des règles RLS et de la migration précédente.
- Recherche des références de l'ancienne API effectuée pendant l'implémentation.
- Aucun test, build, test émulateur ou navigateur n'a été lancé conformément aux consignes de travail en vigueur.

## À faire

- Appliquer manuellement la migration dans Supabase dev.
- Vérifier avec deux comptes : compte inexistant refusé, copie reçue et visible comme note du destinataire, identifiants distincts, original toujours privé chez l'expéditeur, et lecture/modification/suppression de l'original refusées au destinataire.
- N'appliquer à UAT puis prod qu'après validation dev.
