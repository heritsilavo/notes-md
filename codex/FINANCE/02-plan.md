# Plan d’intégration de NoteMD Finance

Date : 23 décembre 2026
État : audit P0 terminé ; socle métier, stockage et parcours P1 implémentés. Migration v6 et parcours Android isolés vérifiés. La migration v7 → v8 et les parcours Android P2, y compris réserve non couverte et rejeu d’un paiement déjà confirmé, ont été validés sur émulateur avec une base isolée synthétique. L’écran Opérations affiche maintenant le montant libre comme inconnu et bloque l’action tant que les réserves dépassent le solde. Le cadrage P3 activités/élevage est confirmé et implémenté localement avec la migration additive v9. L’upgrade d’une base v8 synthétique remplie vers v9, les mouvements d’effectif, les ajustements de stock, les garde-fous de sorties excessives et la clôture/persistance du cycle ont été validés sur émulateur Android avec données synthétiques (sessions 057–058). Le contrôle Android sur émulateur confirme chiffrement fichier, sandbox privée et `allowBackup=false`. L’utilisateur accepte cette validation comme suffisante pour le P1 ; les contrôles sur téléphone physique et les transferts OEM sont reportés sans bloquer le P1. Les vérifications iOS sont également reportées, l’utilisateur n’ayant qu’Android pour l’instant.

## Architecture cible proposée

Ajouter Finance au registre existant par une déclaration de module dans src/modules/finance et une entrée dans src/app/modules/appModules.ts. Garder les écrans et parcours financiers sous la frontière Finance. Les types de routes sont ajoutés aux types partagés. Le profil Finance est local et unique ; le module ne lit pas l’identité Supabase.

Séparer le domaine pur (types, règles de validation, calculs de solde et périodes), les cas d’usage, le dépôt local WatermelonDB et l’interface. Aucun composant UI ne doit calculer les soldes. Les opérations planifiées restent distinctes des transactions effectives. Finance n’utilise ni le modèle NoteDTO ni la file waiting_action.

Réutiliser React Native Paper, le registre, le navigateur, NetInfo si une action en dépend, et la base locale après validation de la sécurité. N’ajouter aucune dépendance sans nécessité démontrée. Pas de connexion bancaire, d’IA ni de synchronisation Finance partielle dans le socle.

## P0 — audit préalable, terminé

- Lire le cahier des charges et les documents Finance.
- Vérifier le dépôt, le registre, la navigation, les modèles, migrations, auth, synchronisation, dépendances et CI.
- Écrire l’audit, le modèle métier, les risques/migrations et ce plan.
- Noter les questions qui doivent être tranchées avant l’écriture de données réelles.

## Décisions confirmées pour P1

1. P1 est local uniquement ; aucune opération Finance ne part vers Supabase.
2. P1 utilise un profil Finance local unique, distinct de l’authentification Supabase, avec protection système de l’appareil. Le contrôle est passé sur émulateur Android API 37 et l’utilisateur accepte l’émulateur comme validation suffisante pour P1. Le contrôle sur téléphone physique et iOS sont reportés hors périmètre courant.
3. Les soldes d’ouverture seront saisis par l’utilisateur avec leur date ; les snapshots historiques ne sont jamais importés automatiquement.
4. Les catégories et enveloppes restent configurables. Aucun montant de référence n’est créé comme opération ou solde réel.

## P1 — MVP local hebdomadaire

### État d’avancement

- Étape 1 réalisée dans le code : types Finance indépendants, six modèles locaux et migration additive v7.
- Étape 2 réalisée avec fonctions pures de soldes, budget hebdomadaire et période de paie, couvertes par des tests de frontière.
- Étape 3 implémentée : accueil, opérations effectives et prévues, comptes, enveloppes hebdomadaires et paramètres de paie.
- Étape 4 validée sur émulateur pour P1 : 9 suites Jest (38 tests) et ESLint Finance passent ; Android devDebug s’assemble avec New Architecture désactivée. La migration v6 → v7 a été exécutée sur une base isolée. Les parcours Finance ont été vérifiés sur une installation Android isolée : comptes et soldes datés, dépense de 15 000 Ar, prévue de 5 000 Ar sans effet sur le solde puis payée une fois, transfert de 70 000 Ar, enveloppe, correction avec motif, annulation et persistance après redémarrage. L’utilisateur accepte ces résultats comme suffisants pour P1.
- Protection/sauvegarde Android : l’APK déclare `allowBackup=false`; l’émulateur API 37 indique `ro.crypto.state=encrypted` et `ro.crypto.type=file`, avec le répertoire de données applicatives en `0700` et la base en `0600`. Le contrôle sur téléphone physique et le comportement des transferts OEM sont reportés et ne bloquent pas P1. Les vérifications iOS sont reportées hors périmètre courant ; l’utilisateur accepte que Finance suive les sauvegardes iOS de Notes.

### Étape 1 : socle métier et données

- Définir les DTO et entités Finance indépendants des DTO de notes.
- Utiliser des montants MGA en entiers sûrs ; valider les bornes et interdire les montants ambigus.
- Définir la sémantique des comptes, dates, statuts, propriétaire/profil et transactions.
- Préparer une migration WatermelonDB v7 additive. Créer modèles et dépôts sans modifier les tables existantes.
- Persister soldes d’ouverture confirmés avec leur date, revenus et dépenses réels, dépenses prévues et enveloppes par semaine.
- Représenter un transfert comme un événement unique et atomique avec compte source et destination, ou justifier un modèle de deux jambes atomiques.
- Assurer qu’une validation prévu → payé lie exactement une transaction effective.

### Étape 2 : calculs déterministes

- Calculer le solde d’un compte depuis l’ouverture confirmée et ses mouvements effectifs.
- Exclure les opérations prévues des soldes.
- Calculer la consommation par semaine civile du lundi au dimanche, en timezone Indian/Antananarivo.
- Maintenir budget hebdomadaire distinct du cycle de paie configurable, par défaut 25 → 24 si confirmé.
- Tester les frontières de semaine, mois et paie, transferts, opérations planifiées et montants invalides.

### Étape 3 : parcours et écrans

- Enregistrer Finance dans le registre, puis ajouter Accueil Finance et opérations rapides.
- Fournir comptes, ajout/modification/annulation d’opérations, transfert, budgets hebdomadaires et historique.
- Présenter Réel, Prévu et À renseigner distinctement. N’afficher un solde que si sa base d’ouverture est confirmée.
- Préserver l’ergonomie et la navigation Notes/Roadmaps.

### Étape 4 : validation P1

- Tests unitaires du domaine, tests d’intégration WatermelonDB/migration et tests de parcours accessibles.
- Parcours d’acceptation du dossier Finance, en particulier dépense de 15 000 Ar, prévu sans effet réel, passage prévu → payé sans doublon, transfert de 70 000 Ar et paie non confirmée.
- Vérifier installation fraîche et montée d’une base v6 avec données Notes/Roadmaps préservées.
- La validation P1 Android sur émulateur est acceptée par l’utilisateur. Garder les contrôles sur téléphone physique/OEM et iOS reportés ; les reprendre seulement si le périmètre ou les besoins changent. Distinguer clairement les validations réellement exécutées.

## P2 — épargne et analyses

Statut : implémentation P2 et migration additive v8 validées sur émulateur Android en base isolée ; les cas de réserve devenue non couverte et de rejeu d’un paiement sont aussi couverts. Une anomalie d’affichage du montant libre négatif a été corrigée et retestée. Voir la [décision 012](../decisions/012-finance-savings-allocation-and-analytics.md) et les [sessions 052](../sessions/052-finance-p2-emulator-validation.md), [053](../sessions/053-finance-p2-transfer-analytics-reconciliation.md) et [054](../sessions/054-finance-p2-edge-cases.md).

### Socle épargne

- Créer des objectifs configurables (fonds d’urgence, projet, autre), cibles et dates facultatives ; ne préremplir aucun montant des documents de référence.
- Enregistrer les affectations dans un journal local explicite par objectif et compte réel. Une affectation ne crée ni compte, ni revenu, ni dépense ; elle réserve une partie du solde déjà présent.
- Afficher séparément trésorerie totale, montant affecté et montant libre. Pour chaque compte, montant libre = solde réel connu − affectations actives adossées à ce compte. Ne pas publier un montant financé/libre si le solde nécessaire est inconnu ou si les affectations dépassent la trésorerie.
- Distinguer affectation d’ouverture, contribution, libération et réaffectation. L’ouverture établit les réserves déjà existantes sans les compter comme une contribution de la période. Une réaffectation entre comptes/objectifs ne change pas l’épargne nette du profil.
- Garder une affectation planifiée distincte des fonds réels ; seule une confirmation atomique crée une contribution et met à jour la progression.
- Si une dépense consomme des fonds réservés, faire choisir les affectations à libérer et enregistrer la libération avec la transaction dans la même écriture atomique. Un transfert peut conserver la réserve avec une réaffectation liée ; il ne devient pas revenu ou dépense.
- Une affectation future planifiée n’augmente pas la progression réelle ni ne réduit le solde réel ; l’afficher comme prévue.
- Représenter une charge récurrente comme une règle qui produit au plus une opération planifiée par échéance. Le paiement reste une transaction effective unique, liée à l’occurrence ; génération répétée, reprise après fermeture ou saisie manuelle ne doit pas dupliquer le paiement.
- Conserver une occurrence récurrente ignorée, annulée ou payée avec un statut distinct afin que le journal montre ce qui s’est passé sans modifier les soldes pour les statuts non payés.

### Analyses déterministes

- Construire un domaine pur pour comparer les semaines complètes et comparables, calculer consommation, variation, rythme et utilisation des enveloppes, puis signaler les périodes incomplètes.
- Calculer progression d’objectif à partir des montants réellement affectés et adossés ; taux d’affectation nette de la période à partir des nouvelles contributions moins libérations, hors affectations d’ouverture et réaffectations. Présenter ce taux avec sa définition, sans le confondre avec un rendement ou une économie garantie.
- Projeter la trésorerie vers la prochaine paie en séparant données réelles, opérations prévues et hypothèses. Les réserves diminuent la trésorerie libre, mais ne sont pas soustraites une seconde fois de la trésorerie totale.
- Ajouter rapprochement d’un compte : comparer le solde observé au calculé ; un écart confirmé passe par l’ajustement P1 justifié, pas par une seconde écriture de rapprochement.
- Ajouter des règles de charges récurrentes avec occurrences prévues idempotentes ; les occurrences sautées, annulées et payées restent distinctes et une occurrence payée se lie à une seule transaction.
- Retourner « inconnu » si le solde d’ouverture, les périodes, les revenus ou les échéances nécessaires ne sont pas assez renseignés. Chaque résultat expose période, formule, sources et données manquantes ; le simulateur travaille sur copie et ne modifie rien.
- Garder l’analyse d’élevage en P3 et l’IA hors P2. Ne pas persister les métriques calculées tant qu’un besoin concret n’est pas établi.

### Implémentation et validation restante

- Types et invariants P2, journal de réserves, affectations planifiées, occurrences récurrentes, calculs purs et parcours Android sont présents dans le code.
- La migration v8 est additive : les nouvelles colonnes sont optionnelles pour les lignes P1 et les tables P2 démarrent sans montants importés.
- La migration v7 → v8, la conservation des lignes Notes/Roadmaps, l’ouverture datée, l’affectation réelle/prévue, la génération répétée sans doublon, le statut ignoré, les paiements avec/sans libération de réserve, le transfert avec réaffectation, la projection, le rapprochement avec écart, la réserve non couverte et le rejeu de paiement ont passé manuellement sur émulateur Android en devDebug ; la persistance après redémarrage est vérifiée. Voir les [sessions 052](sessions/052-finance-p2-emulator-validation.md), [053](sessions/053-finance-p2-transfer-analytics-reconciliation.md) et [054](sessions/054-finance-p2-edge-cases.md).
- Les scénarios Android P2 prévus ont été vérifiés sur émulateur. Aucun test automatisé, lint ou typecheck n’a été lancé pour ces validations.

## P3 — activités et élevage

Statut : règles métier confirmées par l’utilisateur ; domaine, interface et migration additive WatermelonDB v9 implémentés. Le parcours Android principal a été vérifié en devDebug sur un paquet isolé. Les données C01 ne sont pas importées.

### Résultat attendu

- Gérer des activités locales et des cycles d’élevage en lot, avec effectif, coûts, ventes, mortalité, stock et équipement.
- Rattacher une opération monétaire à une activité/cycle via le journal Finance existant ou une référence liée ; aucun coût ou revenu P3 ne crée un second mouvement de trésorerie.
- Afficher séparément ventes confirmées, encaissements effectifs, coûts planifiés, coûts payés, coûts analytiques attribués au cycle, stock restant et équipement durable.
- Calculer des résultats, coûts unitaires, mortalité, marge et seuil de rentabilité déterministes, avec « à renseigner »/provisoire lorsque les données ou la politique de coût manquent.
- Garder les simulations sur une copie des entrées ; aucun scénario de capacité ne crée transaction, vente ou résultat réel.
- Ne pas importer le snapshot historique, ses effectifs, son capital ou son bénéfice estimé. L’utilisateur saisira et confirmera les données d’ouverture.

### Réalisation et validation

- Les règles retenues sont consignées dans la [décision 013](../decisions/013-finance-p3-livestock-scope.md) : suivi par lots, revenus reconnus à la vente, reçus partiels séparés, coût moyen pondéré, équipement hors marge initiale, inventaire d’ouverture confirmé et activité générique avec volaille en premier cas.
- La migration v9 ajoute les tables d’activités, cycles, effectifs, ventes, reçus, coûts, stocks et équipements sans semer de données. Le schéma et le registre ajoutent les modèles P3 aux données Notes, Roadmaps et Finance P1/P2 existantes.
- Depuis Notes, le sélecteur d’applications ouvre Finance, puis le bouton « Activités et élevage » ouvre P3. Sur émulateur Android, un cycle synthétique de 100 poulets, une vente de 10 pour 20 000 Ar et un reçu partiel de 7 000 Ar ont affiché 13 000 Ar à recevoir ; une seule transaction de 7 000 Ar apparaît au journal Finance.
- Le test de stock a ouvert 20 kg d’aliment pour 80 000 Ar puis consommé 5 kg : 15 kg et 60 000 Ar restent en stock, 20 000 Ar sont imputés au cycle et le résultat affiché est 0 Ar. L’écran distingue désormais les dépenses payées directes du coût de stock consommé.
- Dans un second jeu de données synthétiques, un coût prévu de 5 000 Ar reste dans les opérations planifiées. Une dépense réelle de 2 000 Ar attribuée au cycle garde une seule écriture ; un équipement de 30 000 Ar reste hors marge ; un achat de stock de 8 000 Ar lié à 2 kg affiche 2 kg / 8 000 Ar sans seconde transaction.
- L’activité, le cycle, la vente, le reçu et le stock sont restés présents après mise à jour devDebug et redémarrage du paquet isolé `com.notemd.dev.p3verify`, ensuite désinstallé. Aucune installation standard `com.notemd.dev` n’a été remplacée par ce test.
- Jest : 10 suites, 44 tests passés. ESLint ciblé passe. `git diff --check` passe. `tsc --noEmit` conserve six erreurs dans `src/services/remote-notes-services.ts`, sans erreur dans le code Finance P3.
- Le build Android `:app:assembleDevDebug -PreactNativeArchitectures=x86_64 -PnewArchEnabled=false` réussit avec JDK 17. Des avertissements SDK XML, de configuration `react-native-sqlite-storage` et de dépréciation Gradle restent visibles.

### Vérifications reportées

- La migration v8 → v9 a été exécutée sur une base Android synthétique remplie ; les mouvements d’effectif/stock, les refus de sorties excessives et la clôture/persistance du cycle ont aussi été vérifiés en émulateur. Voir les [sessions 057](sessions/057-finance-migration-v8-v9.md) et [058](sessions/058-finance-p3-movements-and-cycle-close.md).
- Le contrôle iOS est hors périmètre actuel, l’utilisateur n’ayant qu’Android.

## P4 — export Finance pour sauvegarde

Périmètre confirmé par l’utilisateur : réaliser un export local des données Finance pour permettre une sauvegarde. Implémentation Android terminée : JSON lisible versionné, 19 tables Finance v9, identifiants et relations préservés, destination choisie dans le sélecteur système Android. Les tables Notes sont exclues et aucune permission générale ni dépendance n’a été ajoutée.

Le fichier n’est pas chiffré ; l’interface le signale. La phase ne comprend pas de synchronisation distante ni d’import/restauration. Build devDebug, ESLint ciblé et export sur émulateur isolé passés. Détail : [décision 014](../decisions/014-finance-backup-export.md) et [session 061](../sessions/061-finance-p4-backup-export.md).

## P5 — navigation mobile Finance

Périmètre confirmé et implémenté. La barre inférieure propose Accueil, Opérations, Comptes, Épargne et Plus. Plus regroupe les enveloppes, les activités et l’élevage, les analyses et rapprochements, les charges récurrentes et les paramètres avec l’export de sauvegarde.

La sélection et les retours sont vérifiés sur émulateur Android en devDebug. Les écrans déjà ouverts restent montés lors des changements d’onglet et la barre se masque pendant la saisie au clavier. Voir la [décision 015](../decisions/015-finance-bottom-navigation.md) et la [session 062](../sessions/062-finance-p5-bottom-navigation.md).

## Recette globale Android

Le [plan de recette 06](06-recette-globale.md) regroupe les contrôles P1 à P5 et les étapes de reproduction. La [session 063](../sessions/063-finance-recette-globale.md) consigne les résultats, les corrections et les vérifications restantes.

## Critères de sortie

Chaque phase doit préserver les fonctionnalités existantes, disposer de migration vérifiée pour tout changement de schéma, et documenter les résultats réels des tests. Aucun commit ou push ne fait partie de ce plan sans demande explicite.
