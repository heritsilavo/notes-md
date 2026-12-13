# Tests et validation

`__tests__/App.test.tsx` monte App avec React Test Renderer et act. `jest.config.js` utilise le preset React Native. Aucun test E2E, snapshot, mock propre au projet ou rapport de couverture identifié. Le workflow assemble des APK. Il n’invoque pas Jest, ESLint ou tsc.

Commencer par des tests sur les mappings et transitions de statut, puis simuler erreurs de Supabase, redémarrage pendant le rejeu et réponses concurrentes. Ajouter un test d’intégration Android de migration v5→v6 avec notes, queue et catégories conservées. Tester ensuite sur appareil le retour, clavier, Markdown, réseaux et variantes. Aucun test exécuté lors de l’audit.
