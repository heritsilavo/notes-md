# Collaboration sur NoteMD

## Avant chaque intervention

- Lire [PROJECT_CONTEXT.md](codex/PROJECT_CONTEXT.md), [PROJECT_MEMORY.md](codex/PROJECT_MEMORY.md) et [PROJECT_STATUS.md](codex/PROJECT_STATUS.md), puis consulter les documents liés à la tâche.
- Avant toute modification, vérifier la branche, le commit courant, l’index et les changements locaux, y compris les fichiers non suivis pertinents. Préserver les modifications du développeur. Effectuer un commit ou un push uniquement sur demande explicite.
- Vérifier les informations de la documentation qui concernent la tâche à partir du code et des configurations en vigueur. En cas d’écart, le code fait référence.

## Pendant l’intervention

- Respecter l’architecture et les conventions existantes, notamment la séparation des écrans, services, modèles et DTO, les écrans en PascalCase et les services en kebab-case. Limiter les changements au périmètre demandé et préserver les fonctionnalités existantes. Éviter les refactorings non demandés.
- Justifier tout ajout de dépendance. Limiter les modifications Gradle, Xcode et CocoaPods aux besoins de la tâche. Pour un changement de build, tenir compte de Yarn Classic en CI, des flavors Android `dev`, `uat` et `prod`, et de la sélection distincte du fichier `.env` lu par Babel.
- Préserver les données utilisateur. Pour tout changement de stockage ou de synchronisation, vérifier les mappings DTO, SQLite et Supabase, la distinction entre l’identifiant local et `supabase_id`, ainsi que le comportement avec des données existantes. Pour un changement de schéma, prévoir et vérifier la migration. Pour un changement de file hors ligne, vérifier la reprise après interruption et conserver les opérations dont l’écriture distante reste à confirmer.
- Ne jamais exposer de secrets, notamment les valeurs de `.env*`, les clés, les jetons et les identifiants de signature, dans les échanges, les logs ou la documentation.

## Après l’intervention

- Documenter les décisions techniques importantes dans `codex/decisions/` et mettre à jour les documents concernés dans `codex/`, dans les limites du périmètre explicitement demandé.
- Pour chaque tâche impliquant des modifications, ajouter un compte rendu dans `codex/sessions/`, sauf si la demande limite explicitement les fichiers modifiables. Consigner l’objectif, le contexte Git, les fichiers concernés, les décisions, les tests réellement exécutés et leurs résultats, ainsi que les vérifications restantes. Indiquer aussi ces résultats et ces vérifications dans la réponse finale.
