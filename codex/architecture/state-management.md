# Gestion d’état

État React local pour brouillon, sélection, listes, modales, progression et filtres. Context pour NetInfo, callbacks de rafraîchissement à l’accueil et mode lecture/édition. Hooks `useNotes` et `useWaitingActions` coordonnent chargement, compteurs et feedback. Les services utilisent des appels ponctuels aux collections. Les relectures sont explicites, notamment au focus et après écriture. Aucun store Redux ou Zustand identifié. Les effets et callbacks mémoïsés doivent conserver des dépendances cohérentes avec les valeurs lues.
