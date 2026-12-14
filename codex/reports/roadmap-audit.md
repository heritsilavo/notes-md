# Roadmap · audit fonctionnel du 9 décembre 2026

Branche `feature/roadmap`, commit `3c965be`. Revue statique et contrôle isolé des transitions. Les parcours sur appareil restent à valider.

## Parcours actuel

| Action | Comportement observé dans le code | Limite |
|---|---|---|
| Ouvrir depuis l’accueil | HomeScreenHeader.tsx, lignes 49–67, choisit création, détail ou liste selon le nombre de roadmaps. App.tsx enregistre les trois routes. | Avec une seule roadmap, après redémarrage, le détail ne donne accès ni à la liste ni à la création d’une deuxième roadmap. |
| Créer | RoadmapCreateScreen valide le titre, prend une description et désactive la validation pendant l’écriture. | La navigation vers le détail laisse le formulaire dans la pile. Vérifier le retour Android et le risque de doublon. |
| Ajouter une étape | RoadmapDetailScreen crée un titre avec le rang nodes.length et le statut locked. Le service trie par ordre croissant. | Aucun verrou pendant l’enregistrement. Deux appuis rapprochés peuvent produire le même rang. Après suppression du rang 1 parmi 0, 1, 2, la prochaine insertion réutiliserait 2. |
| Changer de statut | Un appui sur la ligne fait passer de locked à unlocked, puis completed, puis locked. | Le verrou est manuel. Aucune vérification des étapes précédentes. Une erreur de changement de statut est seulement journalisée. |
| Suivre l’avancement | Liste et détail calculent séparément le nombre terminé divisé par le total, avec 0 % à vide. | Les deux écrans chargent au montage et au focus. La liste fait une lecture des étapes par roadmap après la lecture des parents. |
| Modifier ou supprimer | Les deux services exposent update et delete. | Aucune commande correspondante dans les écrans. La suppression du parent seul peut laisser des étapes orphelines. |

## Données et risques

1. **Bloquant avant mise à niveau.** Le diff de src/database/schema.ts entre c598c88 et 3c965be ajoute roadmaps et roadmap_nodes en v6. src/database/index.ts ouvre notesApp sans migrations. Dans la dépendance installée, adapters/sqlite/index.js de WatermelonDB, lignes 132 et 275, le chemin sans migration prévoit une réinitialisation. Les notes et waiting_action partagent cette base. Aucune perte réelle constatée ou provoquée. Ne pas utiliser une installation v5 contenant les seules copies des données pour cet essai.
2. **Intégrité.** Dans src/services/watermelon-roadmap-service.ts, delete et clearAll détruisent les parents uniquement. Le service des étapes propose deleteByRoadmapId séparément. Deux écritures successives ne garantissent pas une suppression atomique. Les méthodes getById assimilent toute exception à une absence.
3. **Contrat de données.** Les descriptions acceptent null dans les modèles et les créations, les DTO les déclarent facultatives et le schéma exige une chaîne. Normaliser au passage en base. La colonne dependencies est décorée dans RoadmapNodeModel mais absente du DTO et des mappings. Aucun lien de note ou parent d’étape. Aucune synchronisation Roadmap repérée.
4. **Actualisation.** Le détail reçoit à la fois roadmapId et une copie de la roadmap. Seules les étapes sont rechargées. Une future modification du titre rendrait cette copie obsolète.

## Vérifications

- Transpilation du service réel avec TypeScript, écriture update simulée en mémoire. Trois transitions et conservation de l’identifiant validées. Ce contrôle ne couvre ni SQLite ni les gestes.
- TypeScript sans émission, cinq erreurs dans src/services/remote-notes-services.ts aux lignes 44, 101, 154, 178 et 243, types attendus never. Aucun diagnostic Roadmap.
- Jest en série sans cache échoue au chargement de App.test.tsx sur un export inattendu. Aucun test exécuté. Aucun test dédié repéré.
- Aucun build, accès distant, démarrage sur appareil ou essai de migration. Voir la [spécification et les critères de recette](../features/roadmap-v1.md).
