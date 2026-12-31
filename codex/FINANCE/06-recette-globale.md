# Recette globale de NoteMD Finance

## Périmètre

Valider Finance P1 à P5 sur Android en `devDebug`, avec des données synthétiques. La recette couvre les parcours visibles, les calculs, la persistance, les garde-fous et l’export. Les données Notes et Finance déjà présentes sur l’émulateur doivent rester intactes.

L’APK standard peut être remplacé par une installation `adb install -r`. Les saisies de recette se font dans un paquet Android isolé construit depuis le même code. Le profil Android temporaire initial a saturé l’émulateur et a été retiré au redémarrage. Seul le paquet créé pour la recette peut être désinstallé à la fin. Le module Finance reste local, sans synchronisation ni restauration depuis l’export.

## Catégories locales — validation complémentaire

| Scénario | Critère |
| --- | --- |
| A | Les six suggestions apparaissent sans historique et sont sélectionnables directement. |
| B | Taxi de 10 000 Ar dans Transport et enveloppe de 30 000 Ar du même cycle de paie donnent 20 000 Ar restants. |
| C | Une catégorie personnalisée reste disponible dans les autres formulaires après redémarrage. |
| D | Transport, transport et TRANSPORT désignent la même catégorie. Une suggestion proche demande un choix explicite. |
| E | Les catégories textuelles historiques restent lisibles et participent aux calculs des enveloppes. |

Le compte rendu de la [session 065](../sessions/065-finance-categories.md) détaille les contrôles réellement exécutés et les vérifications restantes.

## Préparation et critères

| ID | Contrôle | Résultat attendu |
| --- | --- | --- |
| T01 | Git, branche, index et fichiers locaux | Modifications préexistantes préservées, aucun commit ni push |
| T02 | Jest, ESLint ciblé et TypeScript | Tests et lint Finance réussis, erreurs TypeScript préexistantes relevées |
| T03 | Build `:app:assembleDevDebug` et métadonnées | APK `com.notemd.dev`, variante `devDebug`, environnement Babel dev |
| T04 | Réinstallation sur l’émulateur et lancement | Mise à jour sans effacement du profil existant, démarrage sans erreur |
| T05 | Paquet Android de recette vierge | Finance vide, aucune donnée historique créée automatiquement |
| T06 | Migrations avec données existantes | Versions et intégrité correctes, lignes Notes/Roadmaps et Finance conservées |
| T07 | Accès local Finance | Aucun appel réseau Finance, parcours disponible sans synchronisation |
| T08 | Protection Android | Stockage privé et sauvegarde système désactivée dans le manifeste |
| T09 | Rejeu d’un paiement | Une seule transaction effective et un seul lien pour une opération prévue |

## P1 — comptes, opérations et enveloppes

| ID | Contrôle | Résultat attendu |
| --- | --- | --- |
| P101 | Compte sans solde, puis comptes à ouverture datée | Inconnu affiché pour le premier, soldes confirmés pour les autres |
| P102 | Dépense, revenu et montant invalide | Seules les sommes entières positives sont acceptées, solde exact |
| P103 | Transfert entre deux comptes | Un seul transfert, total de trésorerie inchangé |
| P104 | Opération prévue puis paiement et annulation | Aucun effet avant paiement, une seule transaction après confirmation |
| P105 | Correction et annulation justifiées | Historique conservé, effets sur solde cohérents |
| P106 | Enveloppe du cycle de paie et navigation de cycle | Plafond local au cycle, dépenses effectives affichées séparément |
| P107 | Paramètres de paie et valeurs invalides | Paramètres persistés, salaire prévu sans effet automatique sur les soldes |

## P2 — épargne et analyses

| ID | Contrôle | Résultat attendu |
| --- | --- | --- |
| P201 | Objectif et affectation d’ouverture/contribution | Trésorerie réelle inchangée, montant libre diminué, progression exacte |
| P202 | Affectation excessive ou compte inconnu | Refus sans écriture partielle |
| P203 | Affectation prévue puis confirmation/annulation | Aucune progression avant confirmation, pas de doublon |
| P204 | Dépense ou transfert avec réserve | Libération/réaffectation liée, aucun double comptage |
| P205 | Réaffectation et libération | Total de trésorerie inchangé, journal cohérent |
| P206 | Charge fixe et variable, génération répétée | Occurrences prévues uniques, aucun débit automatique |
| P207 | Ignorer/payer une occurrence | Statut conservé et paiement unique |
| P208 | Analyses, projection et rapprochement | Réel et prévu distincts, ajustement justifié si écart, aucun si égalité |
| P209 | Réserve non couverte et rejeu | Montant libre inconnu, paiement bloqué, pas de doublon |

## P3 — activités et élevage

| ID | Contrôle | Résultat attendu |
| --- | --- | --- |
| P301 | Activité, cycle et effectif confirmé | Cycle daté, effectif d’ouverture explicite |
| P302 | Mortalité, ajout, correction et sortie excessive | Effectif et mortalité exacts, sortie excessive refusée |
| P303 | Vente et encaissement partiel | Vente reconnue à la confirmation, reste à recevoir exact, une seule entrée de trésorerie |
| P304 | Coût prévu et dépense attribuée | Prévu sans débit, dépense liée sans seconde transaction |
| P305 | Stock d’ouverture, consommation et ajustement | Quantité et coût moyen cohérents, stock négatif refusé |
| P306 | Achat lié et équipement | Achat relié une seule fois, équipement exclu de la marge initiale |
| P307 | Simulation et clôture | Simulation sans écriture réelle, cycle clos conservé après relance |

## P4 et P5 — sauvegarde et navigation

| ID | Contrôle | Résultat attendu |
| --- | --- | --- |
| P401 | Export JSON dans un document Android | Format et version corrects, 21 tables Finance (schéma v11), identifiants et relations présents, Notes exclues |
| P402 | Annuler le sélecteur d’export | Message d’annulation, aucun fichier créé |
| P501 | Accueil, Opérations, Comptes, Épargne, Plus | Onglet actif lisible, destinations accessibles |
| P502 | Pages secondaires et retour Android | Plus reste actif et Retour retrouve la liste |
| P503 | Saisie, clavier et changement d’onglet | Barre masquée au clavier, brouillon conservé lors du changement |
| P504 | Sélecteur Notes/Roadmaps/Finance | Modules accessibles, aucun changement de données Notes/Roadmaps |
| P505 | Redémarrage et contrôle SQLite | Soldes, transactions, réserves et cycle persistants, intégrité SQLite correcte |

## Bilan

Les résultats réellement exécutés, les écarts et les contrôles restants sont consignés dans le compte rendu de session associé. Les validations historiques sont distinguées des vérifications de cette recette.

Voir la [session 063](../sessions/063-finance-recette-globale.md) et la [session 070](../sessions/070-finance-end-to-end.md), rejouée avec les cycles de paie.

## Protocole reproductible

### Préparation

1. Relever la branche, le commit, l’index et les fichiers locaux avec `git status --short`, `git branch --show-current`, `git rev-parse HEAD` et `git diff --cached --stat`.
2. Exécuter Jest en série, ESLint sur Finance et `tsc --noEmit`. Relever séparément les erreurs préexistantes.
3. Construire `:app:assembleDevDebug` avec `ENVFILE=.env.dev`, `-PreactNativeArchitectures=x86_64` et `-PnewArchEnabled=false`. Vérifier `output-metadata.json`.
4. Installer le paquet standard avec `adb install -r` si une mise à jour est autorisée. Exécuter les saisies dans un paquet de recette distinct, construit depuis le même code avec un suffixe d’identifiant temporaire. Restaurer le fichier Gradle après le build.
5. Utiliser uniquement des noms préfixés `QA`. Relever les lignes SQLite et les relations après chaque scénario sensible. Ne pas effacer les données du paquet standard.

### Étapes par contrôle

| ID | Manipulations |
| --- | --- |
| T01 | Relever Git avant et après. Vérifier que l’index et les changements préexistants sont conservés. |
| T02 | Exécuter les trois contrôles statiques et conserver leurs codes de sortie. |
| T03 | Construire l’APK et lire son identifiant, sa variante et sa date. |
| T04 | Réinstaller avec `-r`, vérifier le résultat et lancer le paquet de recette pour tester le démarrage sans toucher aux données standard. |
| T05 | Ouvrir Finance dans un paquet de recette vierge et vérifier l’absence de comptes et d’opérations préremplis. |
| T06 | Préparer des bases synthétiques v6, v7 et v8 avec Notes/Roadmaps et Finance si applicable. Mettre à jour le paquet isolé, contrôler la version, les identifiants et `PRAGMA integrity_check`. |
| T07 | Inspecter les imports et appels réseau du module. Sur un appareil de test dédié, ouvrir Finance hors connexion et créer une opération. |
| T08 | Contrôler le manifeste et les permissions du répertoire et de la base du paquet isolé. Vérifier le chiffrement annoncé par Android. |
| T09 | Confirmer deux fois le même paiement prévu dans le service. Vérifier le lien et le nombre de transactions créées. |
| P101 | Créer un compte sans solde et deux comptes datés à 100 000 et 50 000 Ar. Confirmer ensuite le solde du premier sans écraser une ouverture déjà confirmée. |
| P102 | Essayer zéro, puis enregistrer un revenu de 5 000 Ar et une dépense de 15 000 Ar. Vérifier les soldes et les lignes du journal. |
| P103 | Transférer 10 000 Ar entre les deux comptes connus. Vérifier la source, la destination et l’absence de seconde écriture. |
| P104 | Créer deux dépenses prévues. Payer la première, annuler la seconde et vérifier leurs statuts et le lien du paiement. |
| P105 | Corriger une dépense avec un motif, puis l’annuler. Comparer le journal d’audit et le solde. |
| P106 | Créer une enveloppe de catégorie, changer de cycle puis revenir. Vérifier le plafond et les dépenses de chaque cycle. |
| P107 | Essayer un jour de paie hors plage, puis enregistrer le jour 25 et des montants. Vérifier qu’aucun revenu réel n’est créé. |
| P201 | Créer un objectif de 80 000 Ar et lui affecter 20 000 Ar depuis un compte connu. Comparer trésorerie, réservé et libre. |
| P202 | Demander une affectation supérieure au solde. Vérifier le refus et l’absence d’événement supplémentaire. |
| P203 | Prévoir une affectation de 5 000 Ar et la confirmer. En prévoir une autre puis l’annuler. Vérifier la progression et les statuts. |
| P204 | Dépenser une partie réservée en indiquant la libération requise. Transférer ensuite une somme réservée en renseignant sa réaffectation. Vérifier les liens. |
| P205 | Libérer 2 000 Ar, puis déplacer 3 000 Ar de réserve entre comptes. Vérifier le journal et la trésorerie inchangée. |
| P206 | Créer une règle fixe mensuelle, générer deux fois, puis créer une règle variable et sa prochaine échéance. Compter les occurrences. |
| P207 | Ignorer une occurrence et payer une autre. Vérifier les statuts et une seule transaction liée au paiement. |
| P208 | Consulter les semaines complètes et la projection. Rapprocher un solde avec écart et motif, puis répéter la même observation. |
| P209 | Rapprocher un compte sous sa réserve. Vérifier que le libre est à renseigner et que le paiement est bloqué, puis régulariser le compte. |
| P301 | Créer une activité d’élevage et un cycle avec un effectif initial de 100. Vérifier le statut actif. |
| P302 | Enregistrer 2 morts, une entrée de 3 et une correction de retrait de 1. Essayer une sortie de 999 et vérifier le refus. |
| P303 | Essayer une vente sans montant valide, puis vendre 10 unités pour 20 000 Ar. Encaisser 7 000 Ar et vérifier les 13 000 Ar restants. |
| P304 | Prévoir un coût de 5 000 Ar, puis attribuer une dépense existante au cycle. Vérifier qu’aucune nouvelle sortie n’est créée. |
| P305 | Ouvrir un stock de 20 kg valorisé à 80 000 Ar. Consommer 5 kg, retirer 2 kg avec motif et essayer une quantité excessive. |
| P306 | Relier une dépense existante à un achat de stock et une autre à un équipement. Vérifier les liens et l’exclusion de l’équipement de la marge. |
| P307 | Renseigner les hypothèses de simulation et comparer les scénarios 50, 70 et 100. Clore le cycle le jour du début, puis relancer l’application. |
| P401 | Exporter vers Downloads. Vérifier le JSON, les 21 tables, les identifiants uniques et les références. Supprimer uniquement le fichier de test. |
| P402 | Ouvrir le sélecteur puis revenir avec Retour Android. Vérifier le message et l’absence de nouveau fichier. |
| P501 | Ouvrir successivement les cinq onglets et vérifier la sélection de chacun. |
| P502 | Depuis Plus, ouvrir chaque page secondaire puis revenir avec Retour Android. Vérifier que Plus reste sélectionné. |
| P503 | Saisir un montant sans l’enregistrer, vérifier que la barre disparaît au clavier, changer d’onglet puis revenir. Vérifier le brouillon et l’effacer. |
| P504 | Passer de Finance à Roadmaps, puis à Notes et revenir à Finance. Ne créer ni modifier de note ou de roadmap. |
| P505 | Forcer l’arrêt du paquet de recette, le relancer et retrouver le cycle clos. Vérifier les soldes, les liens et `PRAGMA integrity_check`. |

Les scripts de `codex/qa/` ciblent uniquement le paquet Android `com.notemd.dev.financerecette`. Le contrôle du JSON s’exécute avec `node codex/qa/finance-backup-verify.cjs <fichier>`. La lecture SQLite de recette utilise `node codex/qa/finance-snapshot.cjs`.
