# Décision 014 — export Finance pour sauvegarde

Date : 23 décembre 2026
Statut : export Android P4 implémenté et vérifié sur émulateur avec données synthétiques.

## Contexte

Finance P1–P3 est stocké localement dans WatermelonDB/SQLite. L’utilisateur a retenu pour P1 un profil Finance local unique et aucune synchronisation Finance distante. Après validation de P1–P3, il a précisé que P4 doit servir uniquement à exporter les données pour une sauvegarde.

## Décision

- Limiter P4 à un export local des données Finance pour sauvegarde.
- Inclure les enregistrements Finance du périmètre retenu, sans export de contenu Notes implicite.
- Utiliser un JSON lisible et versionné (`formatVersion=1`) ; inscrire aussi la version du schéma WatermelonDB et la date d’export.
- Exporter les 19 tables Finance v9 et préserver les identifiants, valeurs de colonnes et références nécessaires aux relations.
- Laisser Android proposer la destination avec le Storage Access Framework ; ne demander aucune permission générale de stockage.
- Signaler dans l’interface que le fichier JSON n’est pas chiffré et laisser l’utilisateur choisir son emplacement.
- Ne pas ajouter de synchronisation distante à cette phase.
- Ne pas ajouter implicitement une fonction d’import ou de restauration ; la traiter comme une décision distincte si elle est demandée. Demandée depuis : voir la [décision 022](022-finance-backup-restore.md).

## Conséquences

L’export collecte une vue cohérente des seules tables Finance enregistrées dans le schéma courant. Les tests manuels ont confirmé que les enregistrements Notes ne sont pas inclus. Android ouvre le sélecteur système de création de document ; le code n’ajoute pas de permission de stockage ni de dépendance. L’import/restauration reste hors de cette phase.

## Références

- [Plan d’intégration Finance](../FINANCE/02-plan.md)
- [Session 061 — implémentation P4](../sessions/061-finance-p4-backup-export.md)
