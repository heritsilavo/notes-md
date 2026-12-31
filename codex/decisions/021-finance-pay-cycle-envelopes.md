# 021 — Enveloppes et analyses par cycle de paie

## Contexte

Les enveloppes hebdomadaires ne correspondaient pas à l’usage : le salaire est réparti d’une paie à la suivante. Les enveloppes, l’accueil et les analyses suivent désormais le cycle de paie.

## Décisions

- **Identifiant de cycle** : le mois (`AAAA-MM`) où le cycle commence. Avec une paie le 25, `2026-12` couvre du 25 décembre au 24 janvier. Il existe exactement un cycle par mois quel que soit le jour de paie ; changer ce jour recalcule les dates sans détacher les enveloppes. Les jours 29 à 31 sont ramenés au dernier jour des mois courts.
- **Stockage** : la migration v11 ajoute `finance_cycle_budgets` (`cycle_key`, `category_id`, `allocated_mga`). Finance reste local, sans synchronisation Supabase.
- **Données existantes** : `finance_weekly_budgets` n’est ni modifiée ni convertie. Ses lignes restent dans la base et dans l’export, mais ne sont plus affichées. Un plafond hebdomadaire n’a pas d’équivalent mensuel sûr (semaines incomplètes ou absentes).
- **Nouveau cycle** : aucune copie automatique. Un bouton reprend les enveloppes du cycle précédent sans écraser celles déjà créées. Une enveloppe peut être supprimée après confirmation.
- **Dépenses hors enveloppe** : affichées à part. Elles ne réduisent pas le reste des enveloppes, contrairement à l’ancien accueil.
- **Accueil** : reste à dépenser et montant par jour en premier, puis enveloppes, entrées et sorties du cycle, comptes. Une liste de démarrage s’affiche tant qu’il n’y a ni compte ni enveloppe.
- **Navigation** : Enveloppes devient un onglet ; Comptes passe dans Plus et reste accessible depuis l’accueil. Cela modifie la décision 015.
- **Analyses** : bilan, graphique et catégories par cycle au lieu du mois civil (modifie la décision 020). La carte de comparaison hebdomadaire est retirée de l’écran ; ses calculs purs restent dans `analytics.ts`.
- **Couleurs** : un thème Paper propre à Finance remplace le violet par défaut par le bleu NoteMD.
- **Date de saisie** : elle est remise à l’heure courante à chaque ouverture du formulaire. Auparavant, elle gardait l’heure du premier affichage et l’opération pouvait précéder le solde d’ouverture, donc être ignorée dans le solde.

Voir le [compte rendu 069](../sessions/069-finance-pay-cycle-envelopes.md).
