# Décision 039 — registre des applications

Date : 2026-12-17
Statut : adoptée

## Contexte

NoteMD doit héberger plusieurs applications métier sans concentrer leurs écrans dans l’entrée React Native ou coder leurs choix en dur dans AppSwitcher.

## Décision

Chaque application métier vit dans `src/modules/<id>/` et exporte une déclaration `module.ts` avec son identifiant, son libellé, son icône, sa route d’entrée et ses écrans. `src/app/modules/appModules.ts` assemble les déclarations dans `AppModuleRegistry`. Le registre refuse les identifiants, routes et routes d’entrée invalides. La navigation et AppSwitcher consomment cette même source de vérité. Les routes transversales comme AUTH restent montées séparément.

Ajouter une application demande de créer sa frontière fonctionnelle, de déclarer ses écrans et d’ajouter sa déclaration au registre. Toute route doit être ajoutée aux types de navigation partagés. Ce mécanisme applique le pattern Registry à une responsabilité réelle; aucune hiérarchie d’usines ou classes de stratégie n’est introduite.

## Conséquences

- Les applications enregistrées alimentent le menu de sélection et la pile native.
- Les noms de routes doivent être uniques à l’échelle de l’application.
- Le registre manipule les composants d’écran à travers une frontière dynamique explicite, car React Navigation compose une pile de routes hétérogènes.
- Les modules partagent encore les services et contrats racine existants; la migration des données reste hors de ce mécanisme.

## Vérification

Les tests du registre vérifient la résolution par identifiant et route, la composition d’écrans et le rejet des doublons ou d’une route d’entrée manquante.
