# Décisions observées et ouvertes

Le dépôt confirme RN CLI et les hôtes natifs, WatermelonDB, Supabase, les flavors Android et Yarn en CI. Les services et DTO structurent les accès aux données. L’historique confirme l’ajout de relations de notes et des roadmaps. Aucune décision du développeur déduite à partir d’un seul choix de bibliothèque.

Questions à instruire dans les futures interventions. Identifiant canonique de note, politique de conflits, source de vérité des lockfiles, stratégie de signature et niveau de support iOS.

Décision Finance P1 : profil local unique, sans dépendance à Supabase ni synchronisation Finance. Le contrôle de protection Android sur émulateur est accepté par l’utilisateur comme suffisant pour P1 ; les vérifications sur téléphone physique/OEM et iOS sont reportées. Voir [010 — Finance local et profil unique](010-finance-local-profile.md).

Décision Finance 011 : l’utilisateur accepte que Finance suive les sauvegardes iOS système de la base partagée avec Notes ; les vérifications iOS sont reportées, seul Android étant dans le périmètre courant. Voir [011 — Portée des sauvegardes Finance](011-finance-backup-scope.md).

Décision Finance P2 (012) : les objectifs et réserves restent adossés à la trésorerie réelle, sans double comptage. Le code P2 et la migration additive v8 sont validés sur émulateur Android, y compris pour une réserve non couverte et le rejeu d’un paiement confirmé. Voir [012 — Affectations d’épargne et analyses](012-finance-savings-allocation-and-analytics.md).

Décision Finance P3 (013) : choix confirmés par l’utilisateur, migration v9 et code local d’activités/élevage implémentés. L’upgrade manuel depuis une base v8 remplie et les mouvements d’effectif/stock/clôture ont été vérifiés sur émulateur en sessions 057–058. Voir [013 — Périmètre Finance P3 activités et élevage](013-finance-p3-livestock-scope.md) et [le cadrage fonctionnel](../FINANCE/05-p3-activities-and-livestock.md).

Décision Finance P4 (014) : export JSON versionné des 19 tables Finance v9 via le sélecteur de document Android, sans contenu Notes ni permission générale de stockage. Le fichier est lisible et l’interface le signale. Voir [014 — Export Finance pour sauvegarde](014-finance-backup-export.md) et la [session 061](../sessions/061-finance-p4-backup-export.md).

Décision Finance P5 (015) : barre inférieure Accueil, Opérations, Comptes, Épargne et Plus. Les fonctions secondaires sont accessibles depuis Plus. La réalisation est vérifiée sur émulateur Android. Voir [015 — Navigation mobile Finance](015-finance-bottom-navigation.md) et la [session 062](../sessions/062-finance-p5-bottom-navigation.md).

Décision Finance (016) — les achats liés au stock et la clôture respectent la précision journalière des saisies d’activité. Voir [016 — Dates journalières des activités Finance](016-finance-day-based-events.md).

Décision Finance (017) — catalogue local, catégories personnalisées et comparaison compatible avec les valeurs historiques. Voir [017 — Catalogue local des catégories Finance](017-finance-categories.md).

Décision de lancement (018) — l’application ouvre la dernière application choisie dans le sélecteur, stockée localement sous forme d’identifiant de module. Voir [018 — Ouverture de la dernière application](018-last-app-startup.md).

Décision Finance (019) — formulaires d’action dans une fenêtre modale commune (FinanceFormModal). Voir [019 — Formulaires Finance dans une fenêtre modale](019-finance-form-modals.md).

Décision Finance (020) — guidage des écrans, libellés plus clairs et analyses avec graphiques et bilan mensuel. Voir [020 — Guidage, analyses et bilan mensuel Finance](020-finance-guidance-and-reports.md).

Décision Finance (021) — enveloppes, accueil et analyses par cycle de paie, schéma local v11. Voir [021 — Enveloppes par cycle de paie](021-finance-pay-cycle-envelopes.md).

Décision Finance (022) — restauration d’une sauvegarde JSON, par remplacement complet et validé. Voir [022 — Restauration d’une sauvegarde Finance](022-finance-backup-restore.md).
