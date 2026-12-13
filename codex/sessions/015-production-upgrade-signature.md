# Continuité de mise à jour Android — 13 décembre 2026

Objectif : préparer la release GitHub sans bloquer la mise à jour des installations existantes et sans effacer leurs données.

Contexte Git : branche `feature/roadmap`, HEAD initial `2545ab7`, index vide ; seul `AGENT.md` est non suivi et a été préservé. Les quatre secrets de signature sont présents dans GitHub Actions. L'utilisateur a indiqué que des installations issues d'une ancienne release GitHub existent, sans savoir si elles sont UAT ou prod. Les releases publiques visibles jusqu'en septembre 2025 contiennent des APK UAT, sans APK prod public.

Fichiers concernés : `android/app/build.gradle`, `.github/workflows/build.yml`, `scripts/sign-prod-upgrade.sh`, `codex/decisions/005-production-signing.md`, `codex/PROJECT_STATUS.md` et ce compte rendu. La version Android passe à 2. Le workflow conserve les droits nécessaires pour lire les artifacts et commenter la PR.

Décision : le build Gradle prod utilise la nouvelle clé, puis `apksigner` remplace sa signature par une signature avec lignée de rotation entre l'ancienne clé du dépôt et la nouvelle clé. L'ancienne clé signe les versions Android 24 à 32, la nouvelle clé signe à partir de 33. Cela couvre l'ancien schéma de signature des appareils plus anciens tout en permettant la rotation sur Android récent. Dev et UAT conservent leur signature actuelle.

Vérifications réellement exécutées : `apksigner rotate` et `sign` ont réussi sur l'APK prod local. `apksigner verify` a réussi pour API 24 à 32 et API 33 et plus. Sur l'émulateur API 37, `adb install -r` a accepté l'APK avec lignée par-dessus un APK de test signé par l'ancienne clé ; l'heure de première installation est restée inchangée. `bash -n` et `git diff --check` ont réussi. Le nouveau build local version 2 a échoué dans `compileProdReleaseJavaWithJavac` sur un accès refusé à un fichier du cache Gradle. L'APK local de test signé historiquement a planté au démarrage à cause d'un décalage entre bundle JS et bibliothèques natives réutilisées ; ce test ne démontre donc pas la conservation des données applicatives.

Restent à vérifier : build CI natif complet de la nouvelle révision, signature de l'APK produit par la CI, installation et lancement par-dessus un ancien APK réellement distribué avec vérification des données, identification du flavor utilisé par les utilisateurs, sauvegarde durable de la nouvelle clé et de ses paramètres par l'utilisateur. Aucune release prod n'a été publiée pendant cette étape.
