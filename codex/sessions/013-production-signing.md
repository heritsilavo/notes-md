# Préparation de la signature prod — 13 décembre 2026

Objectif : produire un APK `prod` signé avec une clé dédiée pour la future release GitHub, sans changer la signature de `dev` et `uat`.

Contexte Git : branche `feature/roadmap`, commit initial `b8692b0`, index vide. Seul `AGENT.md` est non suivi et a été préservé. L’utilisateur a autorisé la création d’une nouvelle clé de production.

Fichiers concernés : `.gitignore`, `android/app/build.gradle`, `.github/workflows/build.yml`, `codex/PROJECT_STATUS.md`, la décision 005 et ce compte rendu. Les fichiers privés de signature sont conservés sous `.private/release-signing/`, ignorés par Git ; leurs valeurs ne sont pas reproduites ici.

Configuration : le flavor prod emploie une configuration de signature alimentée par variables d’environnement. Dev et UAT gardent la clé debug. La CI décode le keystore depuis un secret GitHub vers le dossier temporaire du runner et passe les paramètres de signature uniquement au build prod.

Vérification locale : `assembleUatRelease` et `assembleProdRelease` ont réussi avec Gradle 8.14, JDK 17, Node 26 et les bibliothèques natives déjà compilées. Les tâches `buildCMake` ont été désactivées par le script temporaire externe au dépôt, comme pour les builds de la session 010. `apksigner verify --print-certs` valide les deux APK et confirme que leurs signatures diffèrent, sans afficher les empreintes. Les premiers essais locaux ont échoué sur le chemin du cache Gradle puis sur le profil Android et un argument PowerShell ; les paramètres ont été corrigés avant les builds réussis.

Restent à vérifier : ajout des quatre secrets GitHub, build CI avec signature prod, sauvegarde durable de la clé et de ses paramètres, compilation C++ native complète, installation de l’APK prod et publication de la release. Un APK prod ancien signé debug ne pourra pas être mis à jour directement avec cette nouvelle signature.
