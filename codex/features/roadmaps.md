# Roadmaps

Depuis l’accueil, ouvrir systématiquement Mes roadmaps. Une carte ouvre le détail et propose deux actions indépendantes. Modifier réutilise le formulaire avec les valeurs existantes. Supprimer demande confirmation et détruit la roadmap et uniquement ses étapes dans un même batch WatermelonDB. Aucune note concernée.

Le parcours présente des jalons de Départ à Arrivée. Les états historiques locked, unlocked, completed correspondent à À faire, En cours, Terminée. Chaque étape propose Commencer, Terminer ou Recommencer, ainsi que Modifier et Supprimer. Le formulaire permet de changer le titre, la description et les prérequis. La suppression confirmée retire aussi les références à cette étape dans les autres étapes de la même roadmap. La progression compte les étapes terminées.

## Évolution vers des branches parallèles

Le calcul routeLevels reçoit les étapes triées et, facultativement, une table des prédécesseurs par identifiant. Sans table, le parcours conserve son ordre. Avec une table complète, chaque niveau regroupe les étapes dont les prédécesseurs sont dans les niveaux précédents. Un cycle ou un prédécesseur absent provoque un retour à l’ordre linéaire sans perte de données.

La colonne dependencies est raccordée au DTO, aux services et au formulaire. Une valeur absente ou nulle conserve le prédécesseur historique dans l’ordre. Un tableau vide indique une racine explicite. Les références doivent appartenir à la même roadmap et les cycles sont refusés à l’écriture. Commencer une étape exige que tous ses prérequis soient terminés. Les niveaux affichent les étapes indépendantes en parallèle et indiquent les prérequis de chaque étape. Le graphe mesure les cartes et trace une courbe SVG pour chaque relation, y compris celles qui traversent plusieurs niveaux. Le parcours linéaire conserve son ancien tracé. Les fenêtres de saisie et de suppression des étapes, ainsi que la confirmation de suppression d’une roadmap, utilisent une fenêtre personnalisée commune.
