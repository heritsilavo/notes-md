# Roadmap locale · spécification proposée

Objectif de la première version proposée — créer plusieurs parcours hors ligne, suivre les étapes et retrouver ses notes Markdown. Les choix ci-dessous restent des propositions produit.

## Lot 1 — Préserver la base et rétablir la navigation

- Déclarer une migration WatermelonDB vers 6 avec les deux createTable conformes au schéma v6 et la passer à SQLiteAdapter. Garder la version 6 pour ce correctif. Ne jamais effacer la base pour résoudre une erreur.
- Conserver les raccourcis actuels. Ajouter « Toutes les roadmaps » au détail, même pour une seule roadmap. Réutiliser la liste existante et son bouton de création. Remplacer le formulaire par le détail après succès. Au retour, éviter de dupliquer la liste dans la pile.
- Charger le parent par roadmapId au focus. Distinguer chargement, absence et erreur avec réessai. Conserver la saisie après échec.

## Lot 2 — Gérer les parcours et les étapes

- Réutiliser le formulaire pour modifier titre et description. Refuser un titre vide après trim. Convertir une description absente en chaîne vide en base. Ajouter au détail des actions distinctes pour modifier et supprimer.
- Confirmer la suppression avec le titre et le nombre d’étapes. Dans un seul writer, préparer les suppressions des enfants et du parent puis les soumettre ensemble par database.batch. Ne jamais supprimer les notes associées.
- Calculer le prochain rang dans le writer avec max(order) + 1, ou zéro à vide. Bloquer les doubles soumissions. Proposer Monter et Descendre avant le glisser-déposer. Réordonner en lot avec des rangs uniques.
- Proposition pour préserver la liberté actuelle de progression : afficher « À faire », « En cours » et « Terminée » pour locked, unlocked et completed. Séparer l’ouverture de l’étape du changement de statut. Permettre de rouvrir une étape terminée. Si des prérequis deviennent obligatoires, définir séparément les règles de blocage et de réouverture.
- Centraliser le calcul de progression, arrondir uniquement à l’affichage et rafraîchir liste et détail après succès. Éviter le double chargement initial.

## Lot 3 — Relier une note existante

Proposition simple : zéro ou une note par étape, une même note réutilisable dans plusieurs étapes. Ajouter note_id facultatif par migration v7 distincte, puis mapper noteId dans le modèle, les DTO et les lectures et écritures du service. Conserver les étapes v6 sans lien.

Réutiliser getAll et getById de watermelon-notes-service.ts pour choisir puis résoudre la note locale. Ouvrir NOTE_EDITOR avec le NoteDTO et les paramètres isEditing et isExistingNote de la route existante. Ne jamais remplacer l’identifiant local par supabase_id. Si la note est absente ou supprimée, proposer de détacher ou remplacer le lien. Ne pas recopier le Markdown dans la description.

Reporter la synchronisation distante, les sous-étapes, les dépendances obligatoires et les vues supplémentaires. Une future synchronisation devra définir les identifiants distants, la propriété, les conflits et la reprise des opérations non confirmées.

## Recette reproductible

| Scénario | Résultat attendu |
|---|---|
| Base de test v5 avec note non synchronisée et action en attente, ouverture v6 puis réouverture | Identifiants, contenus et charge utile de la file inchangés, deux nouvelles tables utilisables. Comparer avant et après hors ligne. |
| Installation neuve et base déjà v6 | Ouverture sans remise à zéro ni duplication de tables. |
| Créer A, fermer, relancer, ouvrir A puis créer B | Les deux parcours sont accessibles depuis la liste. Retour sans formulaire déjà soumis. |
| Titre blanc, double appui puis erreur d’écriture simulée | Aucun titre vide, une seule insertion, saisie récupérable après erreur. |
| Zéro étape, puis une terminée sur trois, puis trois sur trois | 0 %, 33 %, 100 % dans les deux vues, y compris après relance. |
| Supprimer l’étape centrale, ajouter puis déplacer une étape | Ordre unique et stable après redémarrage. |
| Annuler une suppression, simuler un échec du lot puis réussir | Annulation et échec préservent tout. Succès sans orphelins, autre parcours et notes intacts. |
| Passer de v6 à v7, lier la même note à deux étapes, la renommer puis la supprimer | Anciennes étapes conservées, nouveau titre visible, lien manquant gérable sans plantage. |
