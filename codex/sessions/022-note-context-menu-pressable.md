# Session 022 — Menu contextuel des notes sur Android

## Objectif

Rendre l’ouverture du menu contextuel par appui long plus fiable sur une carte de note afin de poursuivre la validation du partage entre comptes dev.

## Contexte Git

- Branche : `develop`
- Commit de départ : `828894c docs(auth): record emulator validation`
- Des modifications AUTH-03/AUTH-04 et des documents locaux étaient déjà présentes ; elles ont été conservées.

## Modification

`NoteItem` utilise désormais `Pressable` pour la carte externe, avec `delayLongPress={450}`, un rôle d’accessibilité bouton et un retour visuel pendant l’appui. Les actions existantes et les modals personnalisées restent inchangées.

## Vérifications

- `git diff --check` : à exécuter après modification.
- Tests Roadmap : à exécuter après modification.
- Vérification émulateur debug avec Metro : l’APK installé n’a pas chargé de façon vérifiable le nouveau bundle après les relances ; aucun succès de menu ne doit être affirmé.

## Restant

Le partage et le transfert doivent encore être validés sur une note temporaire avec les deux comptes dev. Une reconstruction/install native ou une relance Metro correctement attachée devra confirmer l’accès explicite « Options de la note ».
