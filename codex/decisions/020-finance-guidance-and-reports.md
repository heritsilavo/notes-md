# 020 — Guidage, analyses et bilan mensuel Finance

## Contexte

Le parcours Finance complet (compte, opérations, épargne, enveloppes, charges, analyses) a montré que l’application était difficile à suivre : écrans sans explication, états « À renseigner » sans action, libellés techniques (« réserve », « affecté », « semaine civile », fuseau), dates brutes, et une page Analyses faite de chiffres sans visualisation.

## Décisions

- **Guidage** : un composant `FinanceScreenIntro` explique l’usage de chaque écran en une ou deux phrases. Les états vides proposent l’étape suivante (ajouter un compte, créer une enveloppe, configurer la paie).
- **Libellés** : les termes techniques sont remplacés dans les libellés visibles (« Mis de côté », « Disponible hors objectifs », « Opérations prévues / effectuées », « Semaine passée complète »). Les noms de variables et le domaine ne changent pas.
- **Dates** : les dates affichées sont formatées en français (`formatFinanceDay`), jamais en AAAA-MM-JJ brut.
- **Analyses** : un sélecteur de mois, un bilan mensuel en phrases simples (revenus, dépenses, part mise de côté, variation vs mois précédent, trois principales dépenses), un graphique revenus/dépenses sur six mois, et la répartition des dépenses par catégorie. Les calculs existants restent dans la section « Détails ».
- **Graphiques** : dessinés avec `react-native-svg`, déjà présent dans le projet. Aucune nouvelle dépendance.
- **Calculs** : `src/modules/finance/domain/reports.ts`, fonctions pures. Les virements et les corrections d’ajustement ne comptent ni comme revenus ni comme dépenses ; les opérations annulées sont exclues ; le classement par mois suit le fuseau Indian/Antananarivo.

Voir le [compte rendu 068](../sessions/068-finance-guidance-and-reports.md).
