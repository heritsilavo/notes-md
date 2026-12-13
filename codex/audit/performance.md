# Performances

Les lectures complètes, le déchiffrement synchrone et les filtres/tri JS sont les premiers points à mesurer sur des volumes représentatifs. La grille flexible calcule des positions et rend des tuiles visibles. Les vues en ScrollView et l’arbre récursif méritent un test sur hiérarchie profonde. Waiting Actions utilise FlatList. La liste des roadmaps entraîne une lecture d’étapes par roadmap et une répétition au premier focus.

Mesurer le temps du premier écran, le rafraîchissement, les images Markdown et le coût en mémoire. Examiner les timers et les courses de chargement avec fermeture/reprise. Aucun profil Hermes exécuté. Voir NMD-10, NMD-11 et NMD-13.
