# 064 — Préparation de la PR Finance v1

## Objectif et contexte Git

Préparer la publication du module Finance v1 depuis `codex/finance-audit` vers `develop`. Le dépôt GitHub est public. Au début de l’intervention, le commit courant était `21b1fde` et l’index était vide.

## Périmètre et décisions

- Inclure le module Finance local, les migrations additives, la navigation, les tests, les outils de recette et les documents de suivi des phases P1 à P5.
- Retirer des documents dérivés les montants personnels issus du dossier de référence. Conserver les documents sources personnels, les pièces jointes et `AGENT.md` hors du commit.
- Préserver les modifications existantes et publier uniquement la branche Finance. La fusion et la création d’une version publiée restent hors périmètre.

## Vérifications

- Vérification des chemins de l’index et recherche de motifs courants de secrets dans les fichiers destinés à la PR.
- La recette Android et les résultats des tests exécutés sont détaillés dans la [session 063](063-finance-recette-globale.md). Les 12 suites Jest et 53 tests ont réussi, ainsi que le lint ciblé et le build Android `devDebug`.
- Le contrôle TypeScript conserve six erreurs préexistantes dans le service Notes distant.

## Vérifications restantes

- Vérifier le résultat de la CI de la PR.
- Les contrôles complémentaires des valeurs analytiques et du fonctionnement hors connexion restent à effectuer. Les vérifications iOS et sur téléphone physique sont différées.
