# Cycle de vie

Android démarre `MainActivity` avec le nom de composant `Notemd`. `MainApplication` configure l’hôte RN, PackageList, SoLoader et le point d?entr?e DefaultNewArchitectureEntryPoint.load lorsque le flag est actif. iOS instancie `RCTReactNativeFactory` et démarre le même module. Metro charge `index` en développement selon la configuration native. En release iOS, AppDelegate cherche `main.jsbundle`.

Le graphe d’imports initialise SQLite et le client distant. `index.js` enregistre App via AppRegistry. App souscrit à NetInfo et désabonne à son démontage, puis monte les providers visuels et la stack. Home charge la base et inspecte les opérations en attente. Il rafraîchit au focus et réagit à la connectivité. L’éditeur retire les abonnements clavier à son démontage. Les timers de sélection demandent un contrôle distinct.

Aucun gestionnaire AppState spécifique au métier identifié. Vérifier la reprise après suspension, fermeture forcée et changement réseau sur appareil.
