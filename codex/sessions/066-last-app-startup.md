# 066 — Ouverture de la dernière application

## Objectif et contexte Git

Au lancement, rouvrir la dernière application choisie dans le sélecteur (Notes, Roadmaps ou Finance) au lieu de l’accueil Notes.

- Branche `develop`, HEAD `ee79e56`.
- Avant la modification : seul `.gitignore` était modifié (changement du développeur, conservé). Aucun commit ni push.

## Fichiers concernés

- `src/services/last-app-storage.ts` (nouveau) : lecture et écriture de `app_lastModuleId` dans AsyncStorage, erreurs ignorées.
- `src/app/modules/AppSwitcher/AppSwitcher.tsx` : enregistre le module choisi avant la navigation ; `switchTo` reçoit désormais le module complet.
- `src/app/navigation/ApplicationNavigator.tsx` : lit la préférence avant de rendre le navigateur et l’utilise comme `initialRouteName`.
- `codex/decisions/018-last-app-startup.md` et ce compte rendu.

## Décisions

Voir la [décision 018](../decisions/018-last-app-startup.md).

## Vérifications exécutées

- ESLint sur les trois fichiers touchés : 0 erreur, 1 avertissement. Le premier avertissement d’accolades dans `ApplicationNavigator.tsx` a été corrigé.
- `tsc --noEmit` : seules les six erreurs préexistantes de `src/services/remote-notes-services.ts` restent. Une erreur de typage introduite pendant la session (`EnumRouteNames` au lieu de `keyof RootStackParamList`) a été corrigée.
- Pas de changement natif : le test a utilisé le JavaScript rechargé par Metro sur l’APK `devDebug` déjà installé.
- Émulateur `emulator-5554`, paquet `com.notemd.dev` :
  - Sélection de Finance dans le menu, arrêt forcé, relance : l’application s’ouvre sur Finance.
  - Retour sur Notes, arrêt forcé, relance : l’application s’ouvre sur Notes.

## Vérifications restantes

- Cas Roadmaps non testé sur l’émulateur (même mécanisme, route `RoadmapList`).
- Au premier lancement après connexion biométrique, la route restaurée n’a pas été testée.
- Le build Gradle n’a pas été refait : aucune modification native.
