# Décision 022 — restauration d’une sauvegarde Finance

Date : 31 décembre 2026
Statut : implémentée sur Android. Complète la [décision 014](014-finance-backup-export.md), qui réservait la restauration à une demande explicite.

## Contexte

L’export JSON existait, mais aucun moyen de recharger le fichier. Une sauvegarde ne protégeait donc pas d’une perte de téléphone.

## Décision

- **Remplacer, ne pas fusionner.** La restauration efface les données Finance actuelles et reprend celles du fichier. Une fusion pourrait compter deux fois une opération et fausser les soldes.
- **Tout ou rien.** Le fichier est validé en entier avant toute écriture, puis appliqué en un seul lot WatermelonDB, donc une seule transaction SQLite.
- **Confirmation explicite.** L’écran montre la date et le contenu de la sauvegarde, prévient que l’action est définitive et conseille d’exporter d’abord les données actuelles.
- **Compatibilité.** Les sauvegardes des schémas v9 à v11 sont acceptées ; les tables ajoutées depuis restent vides. Une sauvegarde plus récente que l’application est refusée.
- **Validation.** Tables, types, champs obligatoires, identifiants uniques, références, montants entiers et valeurs connues du domaine.
- **Pas de dépendance ni de permission.** Le module natif existant reçoit `openJson` (Storage Access Framework, 32 Mo au plus).
- Notes et Roadmaps ne sont pas touchés. Aucun changement de schéma.

## Conséquences

- Ajouter une table Finance demande de compléter `FINANCE_TABLES` et `TABLE_ADDED_IN` dans `finance-backup-format.ts`. Un test échoue si une table manque à la liste.
- Ajouter une valeur à un type du domaine (statut, type d’opération, etc.) demande de compléter `ALLOWED_VALUES`.
- La fonction exige un nouvel APK. iOS n’a ni export ni restauration.
