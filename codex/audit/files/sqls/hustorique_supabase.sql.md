# sqls/hustorique_supabase.sql

Définition SQL de la table et de ses évolutions.

- Lignes parcourues par inventaire automatique 88.
- Imports et dépendances textuels Aucun via ce relevé.
- Importateurs résolus Aucun via ce relevé.
- Exports déclarés repérés Aucun via ce relevé.
- Symboles repérés et lignes Aucun via ce relevé.
- Composants JSX Aucun via ce relevé.
- Effets repérés Aucun via ce relevé.
- Contrats et interactions. Les symboles et importateurs ci-dessus donnent les points à revalider après un changement.
- Vérification recommandée. Contrôler les consommateurs et les comportements associés dans [le catalogue](../../full-audit.md).


- Définit notes_hist, les instantanés avant/après JSONB et un trigger INSERT/UPDATE/DELETE utilisant SECURITY DEFINER. Examiner les droits et la cohérence avec le hard delete. Aucun trigger distant vérifié.
