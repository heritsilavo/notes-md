# Mémoire du projet

- Finance utilise le schéma local v11 : enveloppes par cycle de paie (v11, voir la [décision 021](decisions/021-finance-pay-cycle-envelopes.md)) et catégories personnalisées (v10). Le catalogue prédéfini et la comparaison normalisée préservent les références textuelles historiques. Voir la [décision 017](decisions/017-finance-categories.md) et la [session 065](sessions/065-finance-categories.md).

- La recette globale Finance Android `devDebug` est documentée dans le [plan 06](FINANCE/06-recette-globale.md) et la [session 063](sessions/063-finance-recette-globale.md). Le paquet standard a été mis à jour avec `adb install -r` et le paquet synthétique a été supprimé. Les six erreurs TypeScript historiques de Notes restent ouvertes.
- Les achats de stock liés et la clôture acceptent les événements du même jour local malgré les heures techniques différentes. Les dates antérieures restent refusées. Voir la [décision 016](decisions/016-finance-day-based-events.md).

- Préserver les noms de colonnes français et les deux identifiants de note. Revoir les mappings DTO/SQLite/Supabase avant toute modification commune.
- Conserver les conventions d’écrans en PascalCase et de services en kebab-case. Les noms historiques font partie des imports actuels.
- Le schéma `notesApp` est à la version 11. Notes/Roadmaps, Finance P1 à P3 et les catégories personnalisées cohabitent localement. Les parcours P2 Android sont consignés jusqu’à la session 054.
- Les choix P3 sont confirmés dans la décision 013 ; l’activité/cycle, les effectifs, ventes/reçus, coûts, stocks et équipements sont implémentés localement. Les revenus comptent à la vente confirmée, les coûts de stock au coût moyen pondéré à la consommation, les équipements sont hors marge initiale, et aucun chiffre historique C01 n’est prérempli. Les parcours Android isolés incluent migration v8 → v9 (session 057), mouvements de mortalité/correction, ajustements de stock, refus des quantités négatives, clôture et persistance après redémarrage (session 058). La validation Android P3 demandée est terminée ; la vérification iOS reste reportée.
- Finance P4 exporte localement un JSON versionné des 21 tables Finance v11 via le Storage Access Framework Android. Les références et identifiants locaux sont gardés ; Notes est exclu. Le fichier est non chiffré et l’interface le dit. Aucun import ou sync n’est ajouté. Voir les sessions 061 et 065.
- Finance P5 utilise une navigation inférieure Accueil, Opérations, Comptes, Épargne et Plus. Les pages secondaires sont accessibles depuis Plus et gardent cet onglet sélectionné. La navigation et la persistance ont été vérifiées sur Android en paquet isolé, voir la session 062.
- Les flavors Gradle et la sélection Babel de `.env` sont deux mécanismes distincts. Les ressources locales ignorées et le fichier initial `AGENT.md` appartiennent au développeur.
- Historique local et intention écrite sont des sources distinctes. La documentation web décrit notamment des ambitions d’authentification, notifications et historique qui demandent une vérification séparée.
- Vérifications ouvertes dans [l’état](PROJECT_STATUS.md) et les [décisions](decisions/README.md).
