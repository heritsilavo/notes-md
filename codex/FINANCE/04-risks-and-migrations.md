# Risques et plan de migration — NoteMD Finance

Date : 22 décembre 2026
État : migration v7 et modèles ajoutés au code ; tests automatisés passés. La migration réelle a été exécutée sur une base v6 isolée avec des données synthétiques. Les contrôles de protection Android sont passés sur émulateur et l’utilisateur accepte cette validation pour P1. Les vérifications sur téléphone physique/transfert OEM et iOS sont reportées et ne bloquent pas le P1 Android.

Mise à jour du 23 décembre : la migration additive v8 → v9 a aussi été exécutée sur émulateur Android avec une base synthétique contenant une note, un compte et une transaction. SQLite est passé de `user_version=8` à `user_version=9`, les trois enregistrements ont été conservés et les tables P3 ont été créées. Voir la [session 057](../sessions/057-finance-migration-v8-v9.md).

La migration v9 → v10 ajoute `finance_categories`. Une fixture synthétique sur émulateur a conservé compte, dépense et enveloppe avec des catégories textuelles. SQLite est intègre après migration et le calcul hebdomadaire reste cohérent. Voir la [session 065](../sessions/065-finance-categories.md).

## Risques à résoudre

| Priorité | Risque | Impact | Traitement requis |
|---|---|---|---|
| Accepté par l’utilisateur | Android déclare `allowBackup=false`. Sur iOS, `notesApp.db` est dans `Documents`, sans exclusion de sauvegarde explicite ; cette base contient Notes et Finance. | Les sauvegardes iCloud ou ordinateur incluent Finance avec Notes. Android désactive la sauvegarde cloud déclarée par l’app, mais certains fabricants peuvent encore autoriser le transfert appareil-à-appareil. | L’utilisateur accepte les sauvegardes système iOS avec Notes et accepte le contrôle Android sur émulateur comme suffisant pour P1. Aucun changement de séparation de base n’est requis. Les contrôles iOS et transferts OEM sur téléphone physique restent reportés. |
| Reporté hors périmètre Android actuel | La base iOS reste SQLite sans chiffrement applicatif. Le code iOS ne fixe pas explicitement l’attribut de protection du fichier. | La protection au repos dépend du code d’accès et des règles iOS ; l’interface biométrique ne protège pas le fichier à elle seule. | L’utilisateur n’a qu’Android pour l’instant ; vérifier iOS avant un déploiement iOS ou l’usage Finance sur cette plateforme. Ne pas réutiliser automatiquement la clé de CryptoJS de Notes. |
| Résolu pour P1 | L’utilisateur a choisi un profil Finance local unique, séparé de Supabase. | Une future association implicite à l’utilisateur connecté pourrait mélanger les périmètres. | Ne pas lire ou écrire user_id depuis Finance. Réexaminer l’identité uniquement si synchronisation future demandée. |
| Résolu pour P1 | Synchronisation Finance distante exclue de P1 par l’utilisateur. La synchronisation existante ne concerne que les notes. | Un branchement naïf sur la file note pourrait perdre, dupliquer ou exposer des mouvements. | Ne créer ni endpoint, ni table Supabase, ni RLS Finance dans P1. Concevoir un protocole Finance propre avant toute synchronisation future. |
| Moyen, volume réel à confirmer | Le schéma v6 est déjà utilisé par notesApp et les migrations existantes décrivent l’évolution vers v6. | Perte d’anciennes données si une base réelle atypique rencontre un cas non couvert par la fixture. | La migration v7 additive a été exécutée sur l’émulateur avec une base isolée, une note, une action en attente, une roadmap et un nœud synthétiques. Vérifier les cas limites et les volumes réels avant déploiement. |
| Élevé | Un transfert ou une validation planifiée mal atomique peut modifier un seul compte ou compter deux fois. | Solde global incorrect. | Définir un événement transfert atomique ; lier prévu et transaction par contrainte logique et écriture unique. Tester redémarrage et répétition. |
| Moyen | Frontières de semaines, cycles de paie et timezone. | Agrégats incorrects pour dates proches de minuit ou du 25. | Persister des instants non ambigus, définir les dates locales à Madagascar et tester frontières lundi/dimanche et paie. |
| Moyen | Références historiques confondues avec soldes actuels. | Solde et rentabilité erronés dès l’onboarding. | Aucune insertion des 170 000 Ar, 1 000 000 Ar de capital ou bénéfice estimé ; demander une saisie et une date confirmées. |
| Élevé préexistant | crypto-js.ts journalise le texte et la clé de chiffrement. | Des valeurs sensibles peuvent atteindre les logs. | Corriger ces logs et vérifier les appels/logs avant d’introduire tout contenu financier ; cette correction n’a pas été faite dans l’audit. |
| Moyen | CI n’exécute pas tests, lint ni typage. | Régression possible sans signal CI. | Pour P1, exécuter les validations ciblées et décider séparément d’une évolution CI ; ne pas étendre le workflow implicitement. |

## Stratégie de migration proposée

1. Conserver le schéma actuel v6 et son application notesApp.
2. Créer une migration WatermelonDB version 7 additive pour les seules nouvelles tables Finance retenues après validation du modèle.
3. Ajouter les classes modèles au Database et créer des dépôts dédiés. Ne renommer, déplacer ou convertir aucune colonne des tables Notes/Roadmaps.
4. Ne pas semer les budgets de référence comme transactions ni créer des comptes/soldes historiques au premier lancement. Les exemples sont des réglages facultatifs, pas des faits financiers.
5. Garder les opérations financières locales dans le P1, conformément au choix utilisateur. Ne pas ajouter de table Supabase ou de politique RLS.
6. Vérifier installation fraîche et migration v6 → v7 avec notes, file d’attente, roadmaps et étapes conservées. Vérifier intégrité SQLite et redémarrage sur les plateformes disponibles.
7. Si le modèle change après P1, ajouter une migration incrémentale suivante ; ne pas modifier rétroactivement la migration publiée vers v7.

## Contrôles de migration à préparer pour P1

- Base fraîche : toutes les collections existantes et Finance sont créées.
- Base v6 avec données : l’application atteint v7 ; les notes, identifiants local/distants, actions en attente et roadmaps restent présents.
- Comptes sans solde d’ouverture confirmé : affichage « à renseigner », pas 0 Ar.
- Migration ne crée aucun utilisateur, compte, budget, transaction ou snapshot d’exemple.
- Écritures Finance et modèles restent cloisonnés des services de notes.
- Reprise après fermeture pendant migration : WatermelonDB termine ou signale proprement l’échec, sans remise à zéro.

## Questions métier encore ouvertes

- Quels soldes réels, comptes et dates seront saisis par l’utilisateur au démarrage ?
- Quelles catégories, allocations initiales, règles de report et paramètres de paie sont souhaités ?
- Quels objectifs, cibles et dates l’utilisateur voudra-t-il créer ? Aucun chiffre d’exemple ne devient une valeur réelle automatiquement.
- Les montants initialement engagés dans C01 sont-ils ventilés, consommés ou encore en stock ? Ces informations sont hors P1 mais empêchent un bilan fiable en P3.

## Implémentation P2 — épargne et analyses

La [décision 012](../decisions/012-finance-savings-allocation-and-analytics.md) est adoptée et implémentée dans le code P2 : une affectation est un sous-ensemble d’un solde de compte réel, jamais un compte ou une transaction supplémentaire. Le total des soldes reste la trésorerie ; le montant affecté est retranché uniquement du montant libre. Une dépense utilisant une réserve requiert une libération explicite liée à la transaction. Si une correction ou un rapprochement rend les réserves non couvertes, aucune réduction silencieuse n’est permise ; les totaux libres/financés concernés restent inconnus jusqu’à régularisation.

Le schéma courant est v8. La migration ajoute trois tables d’épargne/récurrence, une table de plans d’affectation, deux colonnes indexées et un budget essentiel mensuel optionnel. Les métriques sont calculées depuis les comptes, transactions et événements ; les projections restent distinguées des montants effectifs et deviennent inconnues lorsqu’une réserve ne peut pas être couverte. Les règles récurrentes produisent uniquement des opérations planifiées ; une occurrence payée est liée à une seule transaction effective.

Les sessions [052](../sessions/052-finance-p2-emulator-validation.md), [053](../sessions/053-finance-p2-transfer-analytics-reconciliation.md) et [054](../sessions/054-finance-p2-edge-cases.md) consignent les parcours P2 vérifiés en devDebug sur une base Android isolée synthétique : migration v7 → v8, données Notes/Roadmaps conservées, affectations réelles et prévues, récurrence idempotente, paiements avec libération atomique, transfert avec réaffectation, projection, rapprochement, réserve devenue non couverte et rejeu de paiement confirmé. Une réserve dépassant le solde reste inscrite ; les montants libres/financés concernés sont inconnus, et le paiement sur le compte est bloqué. Le double appel de confirmation renvoie une transaction effective unique avec un événement d’audit unique. Une anomalie d’affichage d’un montant libre négatif a été corrigée. L’état persiste après redémarrage et SQLite reste intègre.

## Vérifications réalisées et limites reportées

La migration a été exécutée au démarrage du package Android isolé `com.notemd.dev.migrationtest` sur une copie v6 sans contenu réel, remplacé par des lignes synthétiques. SQLite est passé en version 7 avec `integrity_check = ok`; les lignes synthétiques de `notes`, `waiting_action`, `roadmaps` et `roadmap_nodes` sont restées présentes. Les six tables Finance ont été créées vides. Les parcours d’acceptation Android sont aussi passés sur `com.notemd.dev.financetest` avec des données synthétiques, y compris le redémarrage. Les deux packages et les copies temporaires ont été supprimés ; `com.notemd.dev` n’a pas été remplacé. Le détail est dans les [sessions 046](../sessions/046-finance-migration-v6-v7.md) et [047](../sessions/047-finance-ui-and-protection-review.md).

La configuration indique `android:allowBackup="false"` dans le manifeste principal. Côté iOS, WatermelonDB utilise le répertoire `Documents`; aucun attribut de protection explicite ni exclusion de sauvegarde n’apparaît dans `Info.plist` ou `AppDelegate.swift`. Apple indique que la protection par défaut est « Complete until first user authentication » si un code d’accès est configuré, et que les fichiers `Documents` sont sauvegardés par iCloud et ordinateur. L’utilisateur accepte que la base partagée contienne Notes et Finance dans ces sauvegardes, comme consigné dans la [décision 011](../decisions/011-finance-backup-scope.md). Aucun endpoint Finance, schéma distant, politique RLS Finance ou mécanisme de restauration n’a été ajouté.

Pour Android, le manifeste compilé contient `allowBackup=false`. Sur l’émulateur API 37, `ro.crypto.state=encrypted`, `ro.crypto.type=file`; `run-as` montre `/data/user/0/com.notemd.dev` en mode `0700` et `notesApp.db` en `0600`. Aucun téléphone physique n’était connecté au contrôle ; l’utilisateur a accepté le résultat émulateur comme suffisant pour P1 et reporte les vérifications du comportement OEM. iOS est aussi reporté hors périmètre actuel. Voir les [sessions 048](../sessions/048-finance-android-protection-check.md) et [049](../sessions/049-finance-emulator-accepted.md).

## P3 — activités, élevage et migration v9

La [décision 013](../decisions/013-finance-p3-livestock-scope.md) confirme le suivi par lots, la reconnaissance à la vente, le coût moyen pondéré, l’exclusion des équipements de la marge initiale, un inventaire daté confirmé et un modèle d’activité générique. La migration WatermelonDB additive v9 et le code P3 local sont présents dans le workspace.

Le risque de double comptage reste central : la transaction Finance porte chaque flux réel ; les coûts de cycle, achats de stock et reçus P3 s’y associent sans créer de seconde écriture. Les ventes comptent à la confirmation, les reçus à leur transaction, et le coût du stock consommé utilise le coût moyen pondéré. Les données C01 doivent être revalidées et saisies explicitement ; aucun chiffre historique ne doit être migré comme fait confirmé.

Les parcours Android devDebug via le sélecteur NoteMD → Finance → Activités ont vérifié vente, reçu partiel, transaction Finance unique, dépense attribuée, coût prévu, achat de stock lié, équipement exclu de la marge, consommation au coût moyen pondéré et persistance dans le paquet isolé. L’upgrade manuel v8 → v9 a aussi été passé sur une base Android synthétique remplie ; WatermelonDB a journalisé une migration réussie, les données Notes/Finance ont été conservées et les tables P3 ont été créées. La session 058 valide les mouvements de mortalité et de correction, les ajustements d’entrée/sortie de stock, le refus des sorties qui rendraient les quantités négatives, la clôture du cycle et la persistance après redémarrage ; SQLite reste intègre. Les données C01 ne sont pas importées. Voir les [sessions 056](../sessions/056-finance-p3-implementation.md), [057](../sessions/057-finance-migration-v8-v9.md) et [058](../sessions/058-finance-p3-movements-and-cycle-close.md).

La migration v10 → v11 ajoute `finance_cycle_budgets`. `finance_weekly_budgets` est conservée sans conversion : ses lignes restent dans la base et l’export. Vérifié sur émulateur avec une enveloppe hebdomadaire existante. Voir la [décision 021](../decisions/021-finance-pay-cycle-envelopes.md).
