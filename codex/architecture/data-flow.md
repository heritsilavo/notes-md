# Flux des données

L’accueil convertit les modèles SQLite en DTO, filtre suivant la sélection et le texte, puis délègue la visualisation. L’éditeur manipule un brouillon en mémoire. La création connectée écrit à distance puis localement. La modification met le local à jour avant plusieurs branches distantes. Hors ligne, la file persiste un instantané et les changements. Le rejeu applique les actions distantes et retire celles considérées réussies.

L’import distant manuel lit les notes actives, utilise le titre dans le rapprochement et crée les notes jugées nouvelles. La comparaison demande une version par source et peut écrire la version distante en local. Les roadmaps passent par deux collections SQLite indépendantes de ce flux. Voir [stockage](../documentation/storage.md).
