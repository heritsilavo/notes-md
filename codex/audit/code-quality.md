# Qualité du code

La séparation services/DTO apporte des points d’entrée lisibles. L’éditeur (549 lignes) mélange commandes clavier, formatage et coordination des écritures. Les mappings de notes répètent des champs et conversions. Les retours sentinelles et exceptions distantes ont des contrats variables. La navigation locale est partiellement élargie par ParamListBase et certains handlers utilisent any. Les Context exportés par des écrans racines créent des cycles avec leurs descendants.

À vérifier avec lint et TypeScript. Les conventions de formatage varient entre fichiers. Préserver les comportements existants avec des tests avant d’extraire une responsabilité. Voir [constats](full-audit.md).
