# Décision 013 — Périmètre Finance P3 activités et élevage

Date : 23 décembre 2026
Statut : règles métier confirmées ; implémentation locale et migration additive v9 intégrées. Migration v8 → v9 et scénarios Android P3 validés en émulateur isolé, voir sessions 057–058. iOS reste hors périmètre actuel.

## Contexte

P1/P2 de Finance sont locaux et utilisent déjà une source de vérité pour les comptes, transactions effectives et opérations planifiées. Le besoin P3 porte sur les activités, les cycles d’élevage, les effectifs, la mortalité, les coûts, les ventes, les stocks et les résultats. Une seconde source de trésorerie ou l’import automatique de données historiques produirait des soldes et marges ambigus.

Le schéma courant est WatermelonDB v9 et ajoute les tables P3 sans modifier les lignes Notes/Roadmaps ni Finance v8. Le code métier et l’écran sont dans le workspace. Le périmètre et les limites sont détaillés dans le [document P3](../FINANCE/05-p3-activities-and-livestock.md).

## Décision métier adoptée

- Garder Finance P3 local et hors ligne, sans Supabase, dans la portée P1/P2 déjà confirmée.
- Représenter activité et cycle comme concepts analytiques, sans solde de compte propre. Les comptes et transactions Finance restent la seule source des mouvements de trésorerie.
- Suivre l’effectif par lot avec journal daté des entrées, ventes, mortalités et autres sorties. Rejeter les quantités qui conduisent à un effectif négatif ; signaler les historiques incomplets.
- Lier les coûts analytiques aux transactions ou opérations prévues existantes. La confirmation d’un paiement planifié doit continuer à créer ou retrouver une seule transaction ; le coût P3 n’est pas une seconde sortie d’argent.
- Enregistrer l’achat de consommables comme sortie de trésorerie à son paiement, mais imputer le coût d’un cycle à la consommation ou à l’attribution du stock.
- Reconnaître les revenus au moment de la vente confirmée ; séparer encaissements effectifs et ventes, avec reçus partiels autorisés.
- Valoriser le stock consommé au coût moyen pondéré. Si l’inventaire d’ouverture n’a pas de coût confirmé, garder la quantité et marquer le coût de consommation comme inconnu.
- Suivre équipement durable à part et le laisser hors marge de cycle dans cette version.
- Ne semer aucune donnée du snapshot C01 du 21 novembre 2026. Commencer avec un inventaire daté confirmé par l’utilisateur.
- Garder un modèle d’activité générique, avec la volaille comme premier cas. La migration additive v9 est créée sans réécrire les données existantes de Notes/Roadmaps ou Finance v8.

L’utilisateur a accepté les options recommandées des six choix métier présentés après le cadrage. Les détails sont dans le [document P3](../FINANCE/05-p3-activities-and-livestock.md).

## Conséquences d’implémentation

- Le domaine comporte des journaux d’effectif, de stock et de coûts analytiques, en plus des relations d’activité/cycle et de vente.
- Une même dépense pourra être visible comme sortie de trésorerie dans le journal existant et comme coût analytique dans un cycle ; l’interface devra l’expliquer sans additionner les deux vues.
- Le coût des achats de stock et le coût consommé peuvent apparaître dans des périodes différentes.
- Les résultats historiques resteront provisoires ou incomplets si l’inventaire et les mouvements d’ouverture ne sont pas établis.
- La migration v9 est additive et crée les tables activités, cycles, effectifs, ventes, reçus, coûts, stocks et équipements ; elle ne crée aucune donnée d’exploitation historique.
- Les calculs de capacité restent en mémoire et n’écrivent aucune donnée réelle.

## Validation et références

La décision initiale est consignée dans la [session 055](../sessions/055-finance-p3-scope.md). La [session 056](../sessions/056-finance-p3-implementation.md) consigne le build, les tests et les parcours Android initiaux. Les [sessions 057](../sessions/057-finance-migration-v8-v9.md) et [058](../sessions/058-finance-p3-movements-and-cycle-close.md) documentent l’upgrade v8 → v9 et la validation finale des mouvements, ajustements, garde-fous et clôture sur émulateur Android.
