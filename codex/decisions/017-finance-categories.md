# 017 — Catalogue local des catégories Finance

## Décision

Les 22 catégories proposées au premier usage ont des identifiants stables dérivés de leur nom normalisé. Le catalogue est disponible hors connexion. Les catégories personnalisées sont conservées dans la nouvelle table locale `finance_categories` du schéma v10. La migration v9 → v10 ajoute uniquement cette table.

Les anciennes valeurs textuelles restent dans leurs lignes d’origine. La comparaison des catégories normalise accents, casse et espaces, puis reconnaît les identifiants du catalogue. Les calculs des enveloppes utilisent cette comparaison. Les libellés historiques inconnus restent disponibles dans le sélecteur. Aucun rapprochement approximatif ne modifie les données.

Les six suggestions sont classées à partir de la fréquence et de la date des dépenses effectives et des dépenses encore prévues. Sans historique, l’ordre du catalogue est utilisé. La création vérifie les doublons normalisés dans une écriture locale et propose des libellés proches que l’utilisateur peut choisir.

L’export JSON inclut la nouvelle table. Les champs métier distincts, comme le type de coût d’une activité, conservent leur fonctionnement. Aucun service distant ni dépendance supplémentaire n’est requis.
