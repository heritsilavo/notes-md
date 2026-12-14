# CI et continuité de mise à jour — 14 décembre 2026

Objectif : rendre lisible le résultat de la CI après les builds UAT et prod, et consigner la vérification de mise à jour déjà effectuée.

Contexte Git : branche `feature/roadmap`, HEAD initial `2dfb72e`, index vide ; seul `AGENT.md` est non suivi et a été préservé. La PR #4 reste en brouillon vers `develop`.

Fichiers concernés : `.github/workflows/build.yml`, `codex/PROJECT_STATUS.md`, `codex/sessions/015-production-upgrade-signature.md` et ce compte rendu.

La CI du commit `2dfb72e` a réussi l'installation des dépendances, les builds UAT et prod, la signature de transition, la vérification de cette signature et l'envoi des deux APK comme artifacts. Le seul échec est l'étape facultative de commentaire automatique sur la PR : l'API GitHub a répondu 403 malgré les permissions déclarées. Cette étape a été retirée du workflow et ses permissions spécifiques ont été retirées ; les artifacts restent accessibles dans la CI. Le build et l'artifact `dev` ont été ajoutés pour couvrir les trois environnements demandés.

Avant la consigne de limiter les outils et de laisser les tests manuels à l'utilisateur, un build natif prod local complet a réussi. Sur l'émulateur API 37, un APK signé avec l'ancienne clé a démarré, puis une roadmap et une étape ont été créées. L'APK signé avec la lignée s'est installé par-dessus, a démarré et a conservé ces deux éléments. Ce test utilise deux APK générés du même code et ne remplace pas une vérification depuis l'ancien APK GitHub exact sur un appareil utilisateur.

Vérifications restantes à faire manuellement par l'utilisateur : identifier l'application actuellement installée chez les utilisateurs (`com.notemd.uat` ou `com.notemd`), tester l'APK final sur un appareil contenant des données, sauvegarder durablement la nouvelle clé et ses paramètres. La nouvelle CI après retrait du commentaire doit encore être observée. Aucune release prod n'est publiée à cette étape.
