# Session 037 — Position et icône du sélecteur

Date : 17 décembre 2026
Branche : `feature/app-concept`, changements précédents des sessions 035–036 conservés.
État initial : modifications locales déjà présentes sur cette branche ; `AGENT.md` non suivi, préservé.

## Changements

- L’icône générée à neuf points est seule et alignée à gauche de la recherche, à sa même hauteur.
- `AppSwitcher` est un composant partagé entre l’accueil des notes et la liste Roadmaps. Le menu permet le passage direct dans les deux sens et désactive l’application courante.
- L’asset PNG généré est enregistré dans `icons/generated/app-switcher-9dots.png`.
- `codex/PROJECT_STATUS.md` reflète le nouvel emplacement et le comportement.

## Vérifications

`git diff --check` : réussite. Aucun build ni test automatisé lancé. Vérification sur émulateur restant à faire.
