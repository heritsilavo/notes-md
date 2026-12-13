# 005 — Signature de production Android

Décision du 13 décembre 2026 : conserver la signature debug pour les flavors `dev` et `uat` et employer une clé dédiée pour `prod`. Les APK UAT existants conservent ainsi leur continuité de mise à jour. Les anciens APK prod signés avec la clé debug ne peuvent pas être mis à jour directement par le nouvel APK prod ; cette transition doit être vérifiée avant distribution à des utilisateurs déjà installés.

La clé est créée localement dans `.private/release-signing/`, dossier ignoré par Git et réservé au propriétaire du poste et au processus de build. Le workflow GitHub reçoit son contenu et ses paramètres par les secrets `NOTEMD_RELEASE_KEYSTORE_BASE64`, `NOTEMD_RELEASE_STORE_PASSWORD`, `NOTEMD_RELEASE_KEY_ALIAS` et `NOTEMD_RELEASE_KEY_PASSWORD`. Le fichier keystore est reconstruit dans le dossier temporaire du runner. Aucune valeur secrète n’est stockée dans le dépôt.

La clé et ses paramètres doivent être sauvegardés durablement hors du poste de build. La perte de cette clé empêcherait la mise à jour des APK publiés avec elle. La publication GitHub reste conditionnée par une CI réussie et une validation de l’APK signé.
