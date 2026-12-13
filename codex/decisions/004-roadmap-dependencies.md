# Dépendances des étapes Roadmap

La colonne `dependencies` du schéma v6 est utilisée sans changement de schéma. Sa valeur nulle représente les étapes créées avant l’activation du graphe. Leur prédécesseur est l’étape précédente dans l’ordre, afin de conserver leur parcours. Un tableau vide représente une racine choisie explicitement.

Les nouveaux prérequis sont validés dans le writer WatermelonDB contre les identifiants de la même roadmap et les cycles. Le statut d’une étape ne peut passer de « À faire » à « En cours » que si tous ses prérequis sont terminés. La suppression d’une étape retire ses références explicites dans le même batch.

Le détail répartit les étapes par niveau et indique les prérequis. Le tracé des voies et des jonctions reste une évolution visuelle distincte.
