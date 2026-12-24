# Décision 012 — Affectations d’épargne et analyses P2

Date : 22 décembre 2026
Statut : cadrage adopté ; implémentation P2 et migration v8 validées sur émulateur Android ; réserve non couverte et rejeu de paiement vérifiés en session 054

## Contexte

Le cahier des charges demande des objectifs et réserves adossés à une trésorerie réelle, sans double compter la somme affectée dans le solde des comptes. P1 calcule les soldes à partir d’ouvertures confirmées et de transactions effectives. Le schéma v8 ajoute le journal des réserves, les affectations planifiées et les règles récurrentes.

## Décision métier

- Un objectif (fonds d’urgence, projet ou objectif configurable) n’est pas un compte. Son montant affecté est une partie des fonds existant dans un ou plusieurs comptes réels.
- Une affectation référence son objectif et son compte support. Elle ne peut être marquée financée que si le solde du compte est connu et couvre la somme des affectations actives sur ce compte.
- Le solde réel d’un compte reste calculé à partir de son solde d’ouverture et des mouvements effectifs. L’affectation ne change ni ce solde, ni la trésorerie globale, ni la consommation d’une enveloppe.
- La trésorerie libre d’un compte connu est son solde réel moins ses affectations actives. Le total des comptes n’ajoute jamais les montants affectés ; l’écran sépare « trésorerie réelle », « affectée » et « libre ».
- Une affectation d’ouverture décrit une réserve déjà existante à l’entrée dans P2. Elle peut faire progresser l’objectif, mais ne compte pas comme une contribution effectuée pendant la période sélectionnée.
- Les nouvelles affectations, libérations et réaffectations sont conservées dans un journal local. Une réaffectation entre comptes ou objectifs est neutre à l’échelle du profil et du taux d’épargne.
- Une dépense réelle payée avec des fonds réservés reste une transaction de dépense unique. L’utilisateur choisit les affectations à libérer ; la transaction et les libérations associées sont atomiques. Cette libération ne crée pas une seconde sortie de trésorerie.
- Un transfert de compte reste un transfert neutre. Si la réserve doit suivre l’argent vers le compte de destination, la réaffectation est liée au transfert et écrite atomiquement. Sans cette réaffectation ou libération explicite, le système ne modifie pas silencieusement les réserves.
- Une contribution planifiée n’augmente ni le solde réel, ni les fonds réellement affectés, ni la progression réelle d’un objectif.
- Si un ajustement ou une correction rend après coup des affectations supérieures aux fonds disponibles, le système conserve les événements, signale l’écart et affiche les montants financés/libres concernés comme à régulariser ou inconnus. Il ne choisit pas arbitrairement quel objectif réduire.

## Définitions d’analyse

- **Trésorerie réelle** : somme des soldes réels connus des comptes concernés. Si les comptes nécessaires ne sont pas connus, le total est inconnu.
- **Montant affecté** : somme des affectations réelles encore actives, toujours incluse dans la trésorerie réelle.
- **Montant libre** : trésorerie réelle moins les affectations actives. Il ne tient pas encore compte des charges planifiées ni du coussin prudent, qui sont des déductions distinctes de projection.
- **Progression d’objectif** : affectations réelles et couvertes de l’objectif / cible. Une cible absente ou nulle ne produit pas de pourcentage.
- **Taux d’affectation nette** : nouvelles affectations de la période moins libérations nettes de la période, divisées par les revenus effectifs de la même période. Les affectations d’ouverture et réaffectations sont exclues ; les transferts internes ne figurent ni comme revenu ni comme contribution. L’interface doit expliciter que ce ratio mesure l’argent affecté pendant la période, pas un rendement ni une preuve que les fonds viennent d’un revenu de cette même période.
- **Autonomie du fonds d’urgence** : montant d’urgence réel, couvert et liquide divisé par les dépenses essentielles mensuelles réelles ou par un budget essentiel explicitement choisi ; si cette base manque, le résultat est inconnu.
- Les comparaisons hebdomadaires ne rapprochent que des périodes complètes et comparables. Les projections montrent séparément réel, prévu et estimé, et ne présentent pas de montant « dépensable prudent » si les données indispensables manquent.

## Conséquences d’implémentation

- Les tables locales `finance_savings_goals`, `finance_savings_allocation_events` et `finance_planned_savings_allocations` portent objectifs, événements réels et plans non encore confirmés. Les identifiants de compte, objectif et transaction sont locaux.
- Les métriques restent des calculs purs dérivés des comptes, transactions et événements ; ne pas persister des instantanés de résultats sans besoin démontré. Chaque résultat expose période, formule, sources, qualité/complétude et champs manquants.
- Les charges récurrentes sont des règles qui créent au plus une opération planifiée par échéance. Leur paiement requiert confirmation et se lie à une transaction effective unique ; rejouer la génération ne crée pas de doublon.
- La migration WatermelonDB v8 est additive : elle ajoute les colonnes de récurrence et de dépense essentielle, puis les tables P2. Les tables P1 existantes et leurs lignes ne sont pas réécrites.
- Garder l’élevage analytique en P3. Aucun calcul IA, rendement d’investissement garanti, connecteur bancaire ou synchronisation Supabase n’entre dans P2.
- Les montants d’objectifs, réserves existantes et soldes de départ viennent de l’utilisateur ; aucun chiffre d’exemple du cahier des charges n’est inséré.

## Parcours d’acceptation à couvrir avant livraison P2

1. Affecter 350 000 Ar déjà présents à un fonds d’urgence : le solde des comptes et les dépenses restent identiques, l’objectif progresse de 350 000 Ar, le montant libre baisse de 350 000 Ar.
2. Transférer 70 000 Ar entre deux comptes : la trésorerie totale ne change pas. Si la réserve suit le transfert, la réaffectation est atomique et ne compte pas comme une nouvelle contribution.
3. Enregistrer une dépense couverte par une réserve : une seule transaction de dépense diminue le compte et l’enveloppe ; la libération liée réduit l’objectif, sans deuxième sortie.
4. Saisir une affectation planifiée : elle reste prévue et n’augmente pas la progression réelle.
5. Enregistrer une affectation d’ouverture : elle augmente la progression initiale mais pas le taux de contribution de la période.
6. Avec un solde ou une période de revenus inconnus/incomplets, les métriques dépendantes affichent « inconnu » plutôt qu’une valeur zéro ou une projection présentée comme réelle.
7. Une allocation supérieure au solde support est refusée à la création ; un dépassement causé par une correction ultérieure est signalé, sans réduction silencieuse.
8. Générer ou rejouer la même échéance récurrente ne crée pas plusieurs opérations planifiées ; tant que l’occurrence n’est pas payée, aucun solde ne change, puis son paiement crée ou lie une transaction effective unique.
9. Confirmer un rapprochement avec écart crée au plus un ajustement justifié ; relire ou reprendre l’écran ne duplique pas l’ajustement.

## Vérifications

Le code P2 et la migration v8 sont ajoutés. Les sessions [052](../sessions/052-finance-p2-emulator-validation.md), [053](../sessions/053-finance-p2-transfer-analytics-reconciliation.md) et [054](../sessions/054-finance-p2-edge-cases.md) consignent la migration v7 → v8 et les parcours manuels devDebug sur une base Android isolée synthétique. Le transfert avec réaffectation atomique, les analyses/projections, le rapprochement avec ajustement unique, la réserve devenue non couverte et le rejeu d’une confirmation de paiement sont vérifiés. Le build `:app:assembleDevDebug` final réussit. L’affichage du montant libre négatif a été corrigé ; une réserve non couverte reste entière, ses montants libres/financés sont indiqués comme à vérifier et le paiement sur ce compte est bloqué. Aucun test automatisé n’a été lancé pour ces sessions.
