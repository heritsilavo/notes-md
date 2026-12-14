# Notes

Implémentée. Depuis Home, le bouton + monte l’éditeur. Depuis une carte ou l’arbre, ouvrir un DTO de note pour lire ou éditer. NoteEditor garde titre, corps, sélection et catégories en mémoire, valide l’entrée puis utilise WatermelonNoteService et RemoteNoteService selon le contexte. Le menu de carte mène à une confirmation de suppression. Le service local et le service distant acceptent des identifiants distincts.

Cas limites à tester. Titre vide ou en double, note inexistante, retour sans validation, perte réseau pendant l’enregistrement, erreur distante pendant la suppression. Les transitions hors ligne sont décrites dans [synchronisation](synchronisation.md). Aucun test dédié.
