# Modèle métier proposé — NoteMD Finance

Date : 22 décembre 2026
État : P1 et P2 implémentés ; migration v8 et parcours Android P2 validés en sessions 052 à 054. Le comportement en réserve non couverte affiche maintenant les montants libres/financés concernés comme inconnus et empêche un paiement sur le compte à régulariser.

## Concepts

### Profil financier

Un espace logique qui regroupe comptes, réglages et données financières. Il doit être lié sans ambiguïté soit à un profil local, soit à un propriétaire authentifié. Un changement de session ne doit ni rendre les opérations d’un autre compte visibles ni les transférer automatiquement.

### Compte

Un emplacement de trésorerie réel (espèces, banque, mobile money, activité). Champs conceptuels : identifiant local, profil propriétaire, nom, type, devise, solde d’ouverture entier, date de référence et état actif/archivé. Le solde affiché est calculé à partir du solde d’ouverture confirmé et des événements effectifs postérieurs.

### Transaction effective

Événement monétaire durable avec identifiant local stable, date/heure, montant positif en MGA entier, type, statut, catégorie éventuelle, compte source/destination, libellé, note, activité/cycle éventuel, dates de création/modification et provenance éventuelle. Le signe découle du type et du rôle du compte, pas d’une valeur négative ambiguë.

Types de base P1 : revenu, dépense, transfert, ajustement justifié. Les ajustements doivent garder une justification. Une correction ou annulation ne doit pas effacer silencieusement l’historique demandé par les règles métier.

### Opération planifiée

Engagement futur séparé d’une transaction. Champs conceptuels : profil, montant MGA, date prévue, type, catégorie, compte prévu éventuel, libellé, état et identifiant de la transaction liée. Tant qu’elle n’est pas payée, elle ne change aucun solde réel. Sa validation et la création de la transaction liée doivent être atomiques et idempotentes.

### Charge récurrente — P2

Une règle récurrente (périodicité, prochaine échéance, montant fixe ou à renseigner, compte/catégorie et état) produit au plus une opération planifiée par échéance. Elle ne produit jamais une transaction effective automatiquement. Le paiement confirmé transforme ou lie cette occurrence à une seule transaction réelle ; générer/rejouer une occurrence ne doit pas créer de doublon. Une occurrence sautée ou annulée reste distinguée d’une charge payée.

### Transfert

Déplacement entre deux comptes du même profil. Un seul événement avec montant, compte source et compte destination permet d’appliquer un débit et un crédit dans le calcul de solde ; il ne crée ni revenu ni dépense de consommation et conserve le total. Si l’implémentation adopte deux jambes, elles doivent partager une référence et être écrites atomiquement.

### Budget hebdomadaire

Allocation MGA entière d’une catégorie pour une semaine civile identifiée par son lundi local, avec politique de report facultative. Ce plafond n’est ni un compte, ni une transaction, ni une preuve qu’un montant a été épargné. Les allocations restent éditables et distinctes des budgets de cycle de paie.

### Objectif et affectation d’épargne — P2

Un objectif (fonds d’urgence, projet ou objectif configurable) porte une cible et éventuellement une date, mais n’est pas un compte. Une affectation réserve une partie de l’argent présent dans un compte réel à cet objectif. Elle doit donc référencer le compte support et rester inférieure ou égale au solde connu de ce compte, après les affectations déjà actives.

Une affectation n’est ni une transaction, ni un revenu, ni une dépense. Elle ne change ni le solde du compte ni les dépenses d’une enveloppe ; elle réduit uniquement l’argent non affecté disponible et augmente la progression de l’objectif. Le total des comptes reste la trésorerie réelle ; le total affecté en est un sous-ensemble. Les projections présentent séparément trésorerie totale, fonds affectés et trésorerie libre afin de ne pas additionner deux fois la même somme.

Le journal d’affectations doit distinguer une affectation initiale (solde déjà réservé à l’entrée dans P2), une nouvelle affectation, une libération et une réaffectation vers un autre objectif ou compte. Les affectations initiales font progresser l’objectif, mais ne sont pas comptées comme une épargne créée durant la période. Un transfert réel reste un transfert ; le maintien d’une réserve sur le compte de destination se fait par réaffectation liée au transfert, sans contribution d’épargne supplémentaire.

Si une dépense réelle utilise des fonds réservés, l’utilisateur confirme les affectations à libérer ; l’écriture de dépense et la libération sont enregistrées atomiquement. Une affectation planifiée reste distincte jusqu’à confirmation explicite, puis crée au plus un événement réel. Si une correction ou un rapprochement rend après coup une affectation supérieure aux fonds disponibles, le système signale l’écart et suspend les montants « financés »/« libres » concernés jusqu’à régularisation ; il ne réduit pas silencieusement une réserve.

### Réglages de paie

Montant attendu, jour de versement, compte destinataire et règle de cycle, tous configurables. Une attente de salaire est planifiée ; seule une transaction réelle confirmée augmente le compte.

## Relations et persistance

Depuis le schéma v10, `finance_categories` conserve les catégories personnalisées. Le catalogue de 22 catégories prédéfinies est fourni par le code. Les transactions, opérations prévues, enveloppes et règles récurrentes conservent leurs références locales. Les valeurs historiques textuelles sont comparées aux identifiants normalisés sans réécriture. Les catégories personnalisées sont incluses dans l’export JSON Finance. Voir la [décision 017](../decisions/017-finance-categories.md).

Le schéma WatermelonDB v10 conserve les tables P1, les tables P2 `finance_savings_goals`, `finance_savings_allocation_events`, `finance_planned_savings_allocations` et `finance_recurring_rules`, ainsi que les tables P3. Les colonnes locales indexées soutiennent les recherches par compte, objectif, occurrence et événement lié.

Les identifiants WatermelonDB sont locaux. Un futur identifiant distant doit rester distinct et ne sera nécessaire que si une synchronisation Finance est adoptée. Aucune table ou relation ne doit reprendre les IDs de notes ou détourner waiting_action.

La table `financial_audit_events` existe déjà depuis P1 pour les corrections, annulations et rapprochements. Le journal d’affectations P2 reste append-only ; l’annulation d’une transaction liée ajoute des événements de restauration au lieu de supprimer les affectations d’origine.

## Invariants métier

1. Seuls les mouvements effectifs modifient les soldes.
2. Le solde requiert un solde d’ouverture confirmé et daté ; une valeur inconnue ne devient pas zéro.
3. Un transfert est atomique, interne au profil et neutre sur le patrimoine total.
4. Une opération prévue liée à un paiement ne peut créer qu’une transaction effective.
5. Les montants sont des entiers MGA dans la plage sûre retenue ; les décimales sont rejetées.
6. La semaine est lundi–dimanche à Indian/Antananarivo ; le cycle de paie est indépendant et configurable.
7. Pas d’import initial automatique des exemples historiques, soldes déclarés ou bénéfices estimés.
8. Un propriétaire de données n’est pas inféré à partir du compte actuellement connecté.
9. Le total de trésorerie est la somme des soldes réels connus ; les affectations aux objectifs sont des sous-ensembles de cette trésorerie et ne s’y ajoutent jamais.
10. Une affectation réelle est adossée à un compte dont le solde est connu et à une disponibilité suffisante ; si une donnée nécessaire manque, le financement ou la trésorerie libre est « inconnu », pas zéro.
11. Les transferts et réaffectations entre comptes/objectifs ne créent pas de revenu, de dépense de consommation ni de nouvelle épargne nette à l’échelle du profil.
12. Une dépense payée avec une réserve reste une seule dépense ; la libération associée ne constitue pas une seconde sortie de trésorerie.
13. Une affectation initiale décrit un état déjà existant et ne compte pas comme une contribution de la période.
14. Une règle récurrente ne génère que des opérations prévues ; une occurrence payée se lie à une seule transaction effective.

## Extensions différées

Épargne et analyses P2 : implémentation ajoutée ; migration v7 → v8 et parcours validés sur émulateur avec données synthétiques dans les [sessions 052](../sessions/052-finance-p2-emulator-validation.md), [053](../sessions/053-finance-p2-transfer-analytics-reconciliation.md) et [054](../sessions/054-finance-p2-edge-cases.md). Les objectifs et affectations restent adossés à des fonds réels sans ajouter le montant affecté au total des comptes. Le transfert avec réaffectation, les analyses/projections, le rapprochement, la réserve devenue non couverte et le rejeu d’un paiement sont vérifiés. Le détail métier est dans la [décision 012](../decisions/012-finance-savings-allocation-and-analytics.md).
Activités et élevage P3 : règles confirmées et ajoutées au schéma v9 dans [le cadrage P3](05-p3-activities-and-livestock.md) et la [décision 013](../decisions/013-finance-p3-livestock-scope.md). Les activités/cycles sont analytiques et utilisent les transactions existantes ; le revenu est reconnu à la vente, les reçus sont des transactions distinctes, et le stock est valorisé à sa consommation au coût moyen pondéré. L’équipement reste hors marge initiale.
Notes : lien facultatif vers une note après définition d’une relation stable ; ne jamais convertir un texte réimporté en transaction automatiquement.
Synchronisation : identifiant distant stable, outbox Finance, stratégie de conflit et règles serveur/RLS propres ; ne pas considérer les mécanismes actuels des notes comme suffisants.
