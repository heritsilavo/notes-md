# 018 — Ouverture de la dernière application

## Contexte

Le sélecteur d’applications (Notes, Roadmaps, Finance) change d’application, mais le lancement ouvrait toujours l’accueil Notes. La demande est de rouvrir automatiquement la dernière application choisie.

## Décision

- L’identifiant du module choisi (`notes`, `roadmaps`, `finance`) est enregistré dans AsyncStorage sous la clé `app_lastModuleId`, par `src/services/last-app-storage.ts`.
- L’enregistrement se fait dans `AppSwitcher` au moment du choix, avant la navigation vers la route d’entrée du module.
- Au lancement, `ApplicationNavigator` lit cette valeur avant d’afficher le navigateur et utilise la route d’entrée du module comme `initialRouteName`.
- Sans valeur, valeur inconnue ou erreur de lecture, l’accueil Notes (`EnumRouteNames.HOME`) reste la route par défaut.
- Seul l’identifiant est stocké. Aucune donnée de note ou de finance n’est copiée.

## Raisons

- AsyncStorage est déjà utilisé pour les préférences de la liste de notes (`useNotesListPreferences`) : pas de nouvelle dépendance.
- Le registre des modules fournit déjà `findById` et `entryRoute`, ce qui évite une table de correspondance supplémentaire.

## Conséquences

- Le navigateur n’est rendu qu’après la lecture de la préférence, pour éviter un premier écran sur la mauvaise application.
- La navigation Android reste dans la pile : le bouton retour ne revient pas automatiquement à l’application précédente.

Voir la [session 066](../sessions/066-last-app-startup.md).
