# Session 063 — Recette globale Finance Android

Date — 24 décembre 2026

## Objectif et contexte Git

Vérifier Finance P1 à P5 en `devDebug` sur l’émulateur Android, corriger les défauts rencontrés et fournir un plan de test reproductible.

- Branche `codex/finance-audit`, HEAD `21b1fde197ced06cc2ef670cc118a1d9aa403faa`.
- Index vide au départ et à la fin. Les changements et fichiers non suivis préexistants ont été conservés. Aucun commit ni push.
- L’utilisateur a autorisé le remplacement du paquet installé. `com.notemd.dev` a été mis à jour par `adb install -r`. Les saisies de recette ont été faites dans `com.notemd.dev.financerecette`, puis ce paquet a été désinstallé. Le contenu personnel du paquet standard n’a pas été lu.
- Un essai initial de profil Android temporaire a saturé l’émulateur. Un redémarrage de l’émulateur l’a retiré. Seul le profil propriétaire reste présent.

## Plan et résultats

Le [plan de recette](../FINANCE/06-recette-globale.md) décrit les étapes et les résultats attendus. Les statuts ci-dessous distinguent les contrôles exécutés, les vérifications partielles et les résultats historiques.

| ID | Statut | Résultat observé |
| --- | --- | --- |
| T01 | Réussi | Branche, HEAD, index et fichiers locaux contrôlés. Aucun commit ni push. |
| T02 | Partiel | 12 suites et 53 tests Jest réussis. ESLint Finance ciblé sans erreur. TypeScript signale les six erreurs préexistantes de `remote-notes-services.ts` aux lignes 56, 121, 180, 207, 280 et 383. |
| T03 | Réussi | Build JDK 17 `:app:assembleDevDebug -PreactNativeArchitectures=x86_64 -PnewArchEnabled=false`, avec `ENVFILE=.env.dev`. Métadonnées `com.notemd.dev`, `devDebug`. |
| T04 | Réussi | Mise à jour standard par `adb install -r` réussie. Le paquet isolé issu du même code démarre et exécute les parcours. |
| T05 | Réussi | Finance initialement vide dans le paquet isolé. Aucun compte ou mouvement créé automatiquement. |
| T06 | Historique | Migrations avec données synthétiques validées dans les [sessions 046](046-finance-migration-v6-v7.md), [052](052-finance-p2-emulator-validation.md) et [057](057-finance-migration-v8-v9.md). Aucun changement de schéma pendant cette session. |
| T07 | Partiel | Aucun appel réseau trouvé dans `src/modules/finance`. Les parcours ont utilisé le stockage local. La connectivité de l’émulateur n’a pas été coupée. |
| T08 | Réussi | Manifeste `allowBackup=false`, répertoire privé `0700`, base `0600`, état de chiffrement Android `encrypted`. |
| T09 | Réussi | Le test Jest de rejeu d’un paiement confirme une seule transaction et son lien. |
| P101 | Réussi | Compte inconnu puis confirmation à 1 000 Ar. Deux autres comptes ouverts à 100 000 et 50 000 Ar. |
| P102 | Réussi | Zéro refusé, revenu de 5 000 Ar et dépense de 15 000 Ar enregistrés. Journal et soldes vérifiés. |
| P103 | Réussi | Transfert de 10 000 Ar avec une seule ligne et deux comptes liés. |
| P104 | Réussi | Dépense prévue de 7 000 Ar payée une fois avec lien. Une autre prévision est annulée sans transaction. |
| P105 | Réussi | Correction de 15 000 à 12 000 Ar avec motif, puis annulation. Statut et audit conservés. |
| P106 | Partiel | Enveloppe de 20 000 Ar créée pour une semaine. La semaine suivante est vide et le retour restaure le plafond. Les calculs sont testés par Jest. La consommation après la dépense ultérieure n’a pas été contrôlée visuellement. |
| P107 | Réussi | Jour 32 refusé. Jour 25, salaire de 300 000 Ar et dépenses essentielles de 50 000 Ar persistés sans revenu automatique. |
| P201 | Réussi | Objectif de 80 000 Ar et affectation initiale de 20 000 Ar. Le montant libre diminue sans mouvement de trésorerie. |
| P202 | Réussi | Affectation de 999 999 Ar refusée, sans événement supplémentaire. |
| P203 | Réussi | Prévision de 5 000 Ar confirmée, autre prévision de 1 000 Ar annulée. Seule la confirmation augmente la réserve. |
| P204 | Réussi | Dépense de 70 000 Ar avec libération liée de 2 000 Ar. Transfert de 1 000 Ar avec réaffectation liée à la même transaction. |
| P205 | Réussi | Libération de 2 000 Ar et réaffectation de 3 000 Ar entre comptes. Aucun mouvement de trésorerie pour ces actions seules. |
| P206 | Réussi | Deux échéances fixes générées, aucune au second passage. Une échéance variable de 2 500 Ar créée sans débit. |
| P207 | Réussi | Une échéance fixe ignorée, l’autre payée. SQLite montre un seul paiement lié. |
| P208 | Partiel | Projection affichée, rapprochement de 17 000 Ar, puis même observation sans nouvel ajustement. Les nouveaux tests Jest vérifient les calculs hebdomadaires et la projection chiffrée. Le rapprochement intégral des valeurs affichées reste à vérifier. Voir aussi [053](053-finance-p2-transfer-analytics-reconciliation.md). |
| P209 | Partiel | Réserve supérieure au solde signalée dans Opérations. Le code désactive l’enregistrement dans ce cas. Aucun paiement n’a été tenté sur le bouton désactivé pendant ce passage. Le rejeu de paiement est couvert par Jest et [054](054-finance-p2-edge-cases.md). |
| P301 | Réussi | Activité et cycle créés avec 100 unités à l’ouverture. |
| P302 | Réussi | Deux morts, ajout de trois et correction de retrait d’une unité. Une sortie de 999 est refusée. |
| P303 | Réussi | Montant nul refusé. Vente de 10 unités à 20 000 Ar, encaissement de 7 000 Ar et reste de 13 000 Ar. Une seule entrée de trésorerie. |
| P304 | Réussi | Coût prévu de 5 000 Ar sans débit, puis attribution d’une dépense existante sans seconde sortie. |
| P305 | Réussi | Ouverture de 20 kg à 80 000 Ar, consommation de 5 kg valorisée 20 000 Ar, retrait motivé de 2 kg. Sortie excessive refusée. |
| P306 | Réussi | Achat lié au stock et équipement lié à une autre dépense. Aucune seconde transaction. Équipement exclu de la marge du cycle. |
| P307 | Réussi | Simulations 50, 70 et 100 sans écriture réelle. Clôture du cycle le jour du début, statut clos conservé. |
| P401 | Réussi | Export Android JSON v1, schéma v9, 19 tables Finance et 76 références vérifiées. Aucune table Notes. Fichier synthétique supprimé. |
| P402 | Réussi | Retour depuis le sélecteur Android et message « Export annulé. ». |
| P501 | Réussi | Les cinq onglets et leur sélection ont été vérifiés. |
| P502 | Réussi | Les cinq pages secondaires s’ouvrent et Retour revient à Plus. L’onglet reste sélectionné. |
| P503 | Réussi | Clavier affiché, barre masquée. Brouillon de 1 234 Ar conservé après changement d’onglet, puis effacé. |
| P504 | Réussi | Navigation vers Roadmaps et Notes, puis retour à Finance sans modification de ces données. |
| P505 | Réussi | Après arrêt forcé et relance, cycle clos et effectif de 90 retrouvés. SQLite v9 retourne `integrity_check=ok`. |

## Corrections et décisions

- Ajout de la confirmation datée du solde d’ouverture d’un compte initialement inconnu. Une ouverture déjà renseignée reste protégée contre l’écrasement.
- Validation du montant de vente dans le traitement d’erreur du formulaire. Les erreurs d’activité sont affichées dans la fenêtre de saisie.
- Un achat lié au stock ou une clôture le même jour que l’événement de référence respecte la précision journalière. Un jour antérieur reste refusé. La [décision 016](../decisions/016-finance-day-based-events.md) décrit cet ordre.
- Aucun schéma, dépendance ou réglage Gradle permanent modifié.

Les fichiers de code concernés se trouvent dans `src/modules/finance/`. Les tests ajoutés ou complétés se trouvent dans `__tests__/finance-local-service.test.ts`, `__tests__/finance-activities-domain.test.ts` et `__tests__/finance-analytics.test.ts`. Les outils de recette sont dans `codex/qa/`.

## Environnement et nettoyage

- Android API 37, x86_64. Le paquet standard reste installé en version 1.1.0, code 2.
- Le build isolé a utilisé un suffixe temporaire dans `android/app/build.gradle`. Les octets d’origine ont été restaurés et leur empreinte SHA-256 vérifiée.
- Le paquet isolé et le fichier JSON de test ont été supprimés. Le profil propriétaire est le seul profil Android restant.
- `git diff --check` passe. Gradle signale des fonctionnalités dépréciées.

## Vérifications restantes

- Résoudre les six erreurs TypeScript préexistantes du module Notes dans une tâche distincte.
- Comparer les valeurs affichées des analyses et de la consommation hebdomadaire avec les résultats chiffrés des tests Jest. Vérifier le fonctionnement hors connexion sur un appareil dédié.
- Les migrations historiques n’ont pas été rejouées dans cette session. Les contrôles iOS et sur téléphone physique restent hors du périmètre Android demandé.
