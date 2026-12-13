# 005 — Signature de production Android

Décision du 13 décembre 2026 : conserver la signature historique pour les flavors `dev` et `uat`. Pour `prod`, signer l'APK avec une lignée de rotation : la signature historique est utilisée jusqu'à Android 12L (API 32) et la nouvelle clé à partir d'Android 13 (API 33). Les anciennes installations `com.notemd` signées avec la clé historique peuvent ainsi recevoir une mise à jour sans désinstallation. La version Android passe de 1 à 2.

La clé est créée localement dans `.private/release-signing/`, dossier ignoré par Git et réservé au propriétaire du poste et au processus de build. Le workflow GitHub reçoit son contenu et ses paramètres par les secrets `NOTEMD_RELEASE_KEYSTORE_BASE64`, `NOTEMD_RELEASE_STORE_PASSWORD`, `NOTEMD_RELEASE_KEY_ALIAS` et `NOTEMD_RELEASE_KEY_PASSWORD`. Le fichier keystore est reconstruit dans le dossier temporaire du runner. Aucune valeur secrète n’est stockée dans le dépôt.

La lignée est produite pendant le build depuis les deux clés, puis `apksigner` signe l'APK assemblé par Gradle. Les vérifications couvrent API 24 à 32 et API 33 et plus. La clé historique demeure nécessaire pour les appareils anciens. Les releases publiques du dépôt observées jusqu'en septembre 2025 ne contiennent que des APK UAT ; la signature exacte d'un éventuel ancien APK `com.notemd` distribué en brouillon reste à confirmer.

La clé et ses paramètres doivent être sauvegardés durablement hors du poste de build. La perte de cette clé empêcherait la mise à jour des APK publiés avec elle. La publication GitHub reste conditionnée par une CI réussie, la confirmation de l'APK auparavant distribué et une validation de mise à jour avec données conservées.
