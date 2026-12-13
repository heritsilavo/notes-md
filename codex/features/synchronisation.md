# Synchronisation et hors ligne

Partiellement implémentée. L’éditeur écrit en SQLite quand le réseau est indisponible et une opération peut rejoindre la file persistée. Home détecte les opérations et propose le rejeu. Le menu ouvre l’écran des opérations, où on peut inspecter ou retirer une entrée. L’import manuel compare les notes locales et distantes. Une carte propose une synchronisation et l’éditeur permet l’accès à la comparaison.

Le flux dépend de NetInfo, des collections WatermelonDB et de RemoteNoteService. Les cas à couvrir incluent réponse ambiguë, réexécution, pertes réseau, homonymes, arrivée d’une modification distante et effacement de la file. La comparaison visualise les versions et expose une commande de choix. L??criture du contenu distant est fragilis?e par la confusion d?identifiants, et la branche locale ne pousse pas la version au serveur. Aucun test métier ni convergence démontrée.
