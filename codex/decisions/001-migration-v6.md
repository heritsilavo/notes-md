# Conserver les données locales lors du passage à la v6

La version 6 existe déjà. Enregistrer dans SQLiteAdapter une migration additive depuis la v5, sans changer la version courante. Les deux définitions de tables sont figées dans la migration pour éviter qu’une évolution du schéma courant ne modifie une migration historique. Les notes, leurs identifiants locaux et distants et la file restent inchangés. Les versions antérieures à 5 ne sont pas couvertes.
