# 070 — Recette de bout en bout Finance

## Objectif

Rejouer tout le parcours Finance sur émulateur après le passage aux cycles de paie (session 069).

## Contexte

Branche `develop`, commit `ee79e56`, modifications locales des sessions 066 à 069 non commitées. Émulateur Android API 37, paquet `com.notemd.dev`, JavaScript servi par Metro sur l’APK `devDebug` existant.

Écart au protocole : pas de paquet isolé (build natif d’environ 20 min). La base de développement, qui ne contenait que des données de test, a été copiée, remplacée par une base Finance vide, puis restaurée à l’identique.

## Méthode

Chaque scénario pilote l’interface (saisies et appuis réels), puis compare l’écran et les lignes SQLite. Couverture : P101 à P107, P201 à P209, P301 à P307, P401, P402, P502 à P505, catégories personnalisées, changement du jour de paie, premier démarrage. T09 (double paiement) reste couvert par Jest.

## Défauts trouvés et corrigés

- **Erreurs de formulaire invisibles** : dans les fenêtres, le message restait sous la partie visible (ou derrière la fenêtre, pour l’épargne et le paiement d’une opération prévue). `FinanceFormModal` reçoit une propriété `error`, fixée au-dessus des boutons, utilisée par tous les formulaires.
- **Erreur d’annulation d’opération jamais affichée** : elle apparaît maintenant sur la page Opérations.
- **Saisie abandonnée réutilisée** : après « Annuler », le type et la description revenaient à l’ouverture suivante. Les formulaires Opération, Compte, Épargne et Charge repartent vides.
- **Fermeture accidentelle** : toucher l’extérieur ne ferme plus un formulaire. Croix, Annuler et Retour Android restent actifs.
- **Libellés tronqués** : types de compte (puces sur plusieurs lignes) et action « Ajouter » de l’épargne.
- **Clôture d’un cycle d’élevage** : définitive, elle demande maintenant une confirmation.
- **`finance-backup-verify.cjs`** : accepte le schéma v11 (21 tables) en restant compatible v9 et v10.

## Résultats

- 52 contrôles : 51 passent à leur dernière exécution. P303 (vente et encaissement) a vu ses montants validés, mais s’est arrêté sur un effectif attendu erroné dans le script ; l’effectif de 90 a été confirmé ensuite dans P302. P303 n’a pas été rejoué seul. Aucune erreur JavaScript dans les journaux relevés en fin de parcours.
- Export : 21 tables, 79 références valides, Notes exclues.
- Redémarrage : données identiques, `integrity_check` correct. Réouverture de la dernière application vérifiée aussi pour Roadmaps.
- Jest : 16 suites, 76 tests. TypeScript : aucune nouvelle erreur. ESLint : 0 erreur.

## Non couvert

- iOS, build release, téléphone réel, petite taille d’écran et grande police.
- Plusieurs cycles de données réelles ; passage réel d’un cycle au suivant (couvert par les tests du domaine).
- Sélecteur de date des opérations et des comptes (dates du jour utilisées).
