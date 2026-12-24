# Cadrage P3 — Activités et élevage

Date : 23 décembre 2026
État : règles métier confirmées par l’utilisateur ; migration v9, domaine local et écran P3 implémentés. Les parcours Android devDebug sur paquet isolé couvrent l’accès, les ventes, reçus, mouvements d’effectif, corrections de stock, clôture et persistance. Les vérifications iOS sont reportées.

## Objectif

Permettre à Finance de suivre une activité d’élevage et ses cycles, notamment les effectifs, achats, consommation de stocks, ventes, mortalité et résultats. Le périmètre reste local et fonctionne hors ligne comme P1/P2. P3 ne met pas encore en place de synchronisation, de comptabilité générale ou de gestion d’exploitation complète.

Une activité et un cycle sont des objets d’analyse. Ils ne sont pas des comptes de trésorerie. Les espèces, comptes et paiements restent dans les comptes et le journal Finance existants. Cette séparation permet de distinguer ce qui s’est passé dans le cycle de l’endroit où l’argent a été gardé ou payé.

## Périmètre fonctionnel

### Activité et cycle

- Une activité possède un nom, un type, un état actif/archivé et des réglages locaux. Une activité peut contenir plusieurs cycles.
- Un cycle représente un lot identifié, avec au minimum une date de début, un état préparation/en cours/clos, un type d’élevage, un effectif initial confirmé et des notes facultatives.
- Les vues distinguent cycle en cours, cycle clos et données encore à saisir. Clore un cycle ne transforme pas automatiquement une estimation en résultat réel.
- Les comptes Finance restent la source des soldes. Une association analytique au cycle ou à l’activité ne déplace pas de fonds et ne crée pas un compte dédié.

Le suivi par lot est retenu pour le premier périmètre, avec des mouvements d’effectif datés plutôt qu’une fiche par animal. Le modèle générique couvre d’autres activités et unités ; la volaille est le premier cas d’usage.

### Effectifs et mortalité

Conserver un journal de mouvements positifs d’effectif : effectif d’ouverture, ajout ou transfert entrant, vente, mortalité, autre sortie, correction justifiée. Pour un cycle dont le journal est complet :

`effectif restant = effectif initial + entrées − ventes − mortalités − autres sorties`

Le service refuse une sortie qui ferait passer le restant sous zéro. Une correction conserve sa date, sa quantité et son motif. Le bilan indique « incomplet » si l’ouverture ou une période de mouvements n’est pas confirmée.

La mortalité en pourcentage est calculée comme `mortalités cumulées / effectif d’ouverture et entrées cumulées × 100`, seulement si le journal est complet et si le dénominateur est positif. Une correction d’effectif conserve sa date et son motif.

### Dépenses, coûts de cycle et trésorerie

- Un mouvement réel d’argent reste une transaction Finance existante. Le coût analytique peut référencer cette transaction, mais ne doit jamais en créer une seconde.
- Une dépense prévue reste dans `financial_planned_transactions` et ne réduit pas le solde réel. Lorsqu’elle est payée, la transaction effective unique déjà créée par le parcours P1/P2 sert de référence au coût.
- Une dépense immédiatement consommée (par exemple soin ou transport) peut être attribuée au cycle avec une référence de transaction et une catégorie analytique.
- Un achat de consommable en stock réduit la trésorerie au paiement, mais ne devient coût d’un cycle qu’à la consommation/attribution. Le reliquat reste du stock et n’est pas imputé automatiquement au cycle.
- Dans cette version, une dépense est attribuée à un seul coût/cycle et ne peut pas être affectée une seconde fois. Les allocations partielles et remboursements restent hors périmètre.
- Les données historiques importées ne sont ni des transactions ni des soldes confirmés tant que l’utilisateur ne les a pas vérifiées.

Les écrans et calculs doivent séparer : dépenses prévues, trésorerie effectivement payée, coûts analytiques affectés au cycle, stock non consommé et équipement durable. Un décalage entre paiement et consommation est normal et doit rester visible.

### Ventes et encaissements

Une vente décrit au minimum une date, une quantité, un prix ou montant total confirmé, une unité/produit et un cycle. Elle diminue l’effectif au moment de la sortie des animaux. L’encaissement est représenté par la transaction Finance existante qui référence la vente ; le solde client éventuel ne doit pas être confondu avec l’argent encaissé.

Le revenu est reconnu à la vente confirmée. L’interface montre séparément le montant vendu et les encaissements effectifs. Plusieurs versements partiels peuvent être liés à une vente ; chaque versement crée une transaction Finance unique, atomiquement liée au reçu.

### Stocks et équipements

P3 propose un registre de stock simplifié pour aliments, soins, combustible ou autres consommables : article/unité, mouvements datés (ouverture confirmée, achat, consommation, correction, sortie), quantité et provenance. Les quantités doivent se réconcilier et ne pas devenir négatives. Le coût moyen pondéré est retenu pour valoriser les consommations. Si le coût d’un inventaire d’ouverture est inconnu, les quantités restent utilisables, mais les coûts consommés concernés et le résultat restent inconnus.

Les équipements durables (par exemple cage ou matériel réutilisable) sont distincts des consommables. Leur achat est relié à une transaction réelle, mais n’entre pas dans la marge initiale du cycle. Aucun amortissement ou allocation par cycle n’est appliqué dans cette version.

### Résultats et simulations

Les calculs sont des fonctions déterministes et exposent période, formule, sources, état de complétude et données manquantes. Ils ne sont pas persistés comme faits financiers.

- **Résultat analytique du cycle** : revenus reconnus selon la politique choisie moins coûts attribués selon la politique de stock et d’équipement. Tant qu’une politique ou donnée nécessaire manque, le résultat est provisoire ou « à renseigner ».
- **Coût par animal vendu** : coût analytique du cycle divisé par le nombre vendu, uniquement si les deux valeurs sont complètes et le dénominateur positif.
- **Marge** : ventes reconnues moins coûts attribués ; afficher séparément le flux de trésorerie encaissé.
- **Seuil de rentabilité** : estimation calculée à partir d’un prix net par animal et de coûts explicités. Ne pas présenter de valeur si prix, coût ou charges nécessaires manquent ou sont nuls.
- **Besoin pour redémarrer** : estimation fondée sur les quantités et prix actuels saisis par l’utilisateur, séparée d’un solde réel et signalée comme hypothèse.
- **Comparaison des cycles** : comparer uniquement des cycles dont l’espèce, les unités, les périodes et les règles de coût sont compatibles ; exposer les différences de complétude.
- **Scénario de capacité** : travailler sur une copie d’entrées. Ne créer ni cycle, ni stock, ni vente, ni transaction ou résultat réel avant confirmation de l’utilisateur.

## Données initiales et références historiques

Le dossier de référence contient un snapshot historique C01. Ses effectifs et montants sont des éléments de référence dont l’état actuel reste à confirmer. Aucun chiffre n’est inséré au premier lancement, dans une migration, un cycle ou un compte.

Pour démarrer C01, l’utilisateur doit confirmer séparément l’effectif vivant à la date de reprise, les ventes et mortalités déjà survenues, le stock encore présent, les coûts payés/impayés et la trésorerie actuelle. Les dépenses domestiques restent séparées des coûts d’élevage sans confirmation explicite.

## Modèle local et migration additive v9

La migration WatermelonDB additive v9 ajoute :

- `finance_activities` et `finance_activity_cycles` ;
- `finance_cycle_headcount_events`, `finance_cycle_sales` et `finance_sale_receipts` ;
- `finance_cycle_costs` liés aux transactions effectives ou prévues ;
- `finance_stock_items` et `finance_stock_movements` ;
- `finance_equipment`, hors coût de cycle initial.

Les liens vers la trésorerie utilisent les identifiants locaux existants. Une allocation analytique ne recopie pas une écriture de trésorerie. Les tables et lignes Notes/Roadmaps et Finance v8 restent intactes. La migration ne crée aucun cycle, compte, mouvement, stock ou montant historique.

## Choix métier confirmés

1. Suivre les effectifs par lots, sans fiche individuelle d’animal.
2. Reconnaître les ventes à la confirmation ; enregistrer séparément les encaissements partiels comme transactions réelles.
3. Valoriser les consommations selon le coût moyen pondéré. Une valeur d’ouverture inconnue rend les coûts concernés inconnus.
4. Suivre les équipements à part, hors marge initiale des cycles.
5. Commencer par un inventaire daté et confirmé par l’utilisateur ; ne pas reconstituer ou importer C01 automatiquement.
6. Garder le modèle d’activité générique et commencer par l’élevage de volailles.

## Validation

Jest passe (10 suites, 44 tests), ESLint ciblé et `git diff --check` passent. Le build Android devDebug passe avec JDK 17. Le parcours sur émulateur a été ouvert depuis le sélecteur d’applications. Une vente de 20 000 Ar avec reçu de 7 000 Ar relié à une unique transaction Finance laisse 13 000 Ar à encaisser. Un inventaire de 20 kg / 80 000 Ar dont 5 kg ont été consommés au coût moyen pondéré de 4 000 Ar/kg laisse 15 kg / 60 000 Ar et impute 20 000 Ar au cycle. Un coût prévu de 5 000 Ar reste planifié ; une dépense effective de 2 000 Ar est attribuée sans nouvelle sortie ; un équipement de 30 000 Ar est exclu de la marge ; un achat de stock de 8 000 Ar lié à 2 kg crée 2 kg / 8 000 Ar de stock sans seconde transaction. Les données synthétiques ont persisté après mise à jour devDebug et relance du paquet isolé, ensuite désinstallé.

Le typecheck global conserve six erreurs dans `src/services/remote-notes-services.ts`, sans erreur Finance P3. L’upgrade manuel d’une base Android v8 synthétique préremplie a passé sur émulateur : la version SQLite est passée de 8 à 9, une note, un compte et une transaction ont été conservés, et les tables P3 ont été créées. Sur un cycle synthétique de 20 poulets, une mortalité de 2 puis une correction justifiée de −1 donnent 17 restants et 10 % de mortalité. Un stock d’ouverture de 10 kg / 50 000 Ar, corrigé de −2 kg puis +1 kg à 8 000 Ar, donne 9 kg / 48 000 Ar. Les corrections qui rendraient le stock ou l’effectif négatif sont refusées et n’ajoutent pas de mouvement. Le cycle se clôture, son résultat devient confirmé et l’effectif, le stock et la clôture persistent après redémarrage ; `PRAGMA integrity_check` renvoie `ok`. La vérification iOS est reportée à la demande de l’utilisateur. Les détails figurent dans les [sessions 056](../sessions/056-finance-p3-implementation.md), [057](../sessions/057-finance-migration-v8-v9.md) et [058](../sessions/058-finance-p3-movements-and-cycle-close.md).
