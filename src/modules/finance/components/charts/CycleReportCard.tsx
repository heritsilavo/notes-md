import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';
import type {FinanceCategory} from '../../domain/categories';
import {categoryLabel} from '../../domain/categories';
import type {CycleReport} from '../../domain/reports';
import {formatMoneyMGA} from '../../format-finance';

type Props = {
  report: CycleReport;
  categories: FinanceCategory[];
};

const NBSP = '\u00a0';

function formatPercent(ratio: number): string {
  return `${Math.round(ratio * 100)}${NBSP}%`;
}

// Phrases simples décrivant le cycle ; chaque phrase reprend les montants et la comparaison du rapport.
export function buildReportLines(report: CycleReport): string[] {
  if (report.transactionCount === 0) {
    return ['Aucune opération effective sur ce cycle.'];
  }
  const lines: string[] = [];
  if (report.incomeMGA > 0) {
    let outcome: string;
    if (report.netMGA < 0) {
      outcome = `tes dépenses dépassent tes revenus de ${formatMoneyMGA(-report.netMGA)}`;
    } else if (report.savingsRate !== null) {
      outcome = `il te reste ${formatMoneyMGA(report.netMGA)} (${formatPercent(report.savingsRate)} de tes revenus)`;
    } else {
      outcome = `il te reste ${formatMoneyMGA(report.netMGA)}`;
    }
    lines.push(`Tu as gagné ${formatMoneyMGA(report.incomeMGA)} et dépensé ${formatMoneyMGA(report.expenseMGA)} : ${outcome}.`);
  } else {
    lines.push('Aucun revenu enregistré sur ce cycle.');
    if (report.expenseMGA > 0) {
      lines.push(`Tu as dépensé ${formatMoneyMGA(report.expenseMGA)}.`);
    }
  }

  if (report.expenseVariation === null) {
    lines.push('Pas de dépenses sur le cycle précédent pour comparer.');
  } else {
    const percent = Math.round(Math.abs(report.expenseVariation) * 100);
    if (percent === 0) {
      lines.push('Tes dépenses sont stables par rapport au cycle précédent.');
    } else {
      const direction = report.expenseVariation > 0 ? 'hausse' : 'baisse';
      lines.push(`Tes dépenses sont en ${direction} de ${percent}${NBSP}% par rapport au cycle précédent.`);
    }
  }
  return lines;
}

// Résumé en langage simple et top 3 des catégories de dépenses du cycle.
export default function CycleReportCard({report, categories}: Props) {
  const lines = buildReportLines(report);
  return (
    <View style={styles.container}>
      {lines.map(line => (
        <Text key={line} style={styles.line}>{line}</Text>
      ))}
      {report.topCategories.length > 0 ? (
        <View style={styles.top}>
          <Text variant="labelLarge" style={styles.heading}>Principales dépenses</Text>
          {report.topCategories.map(share => (
            <View key={share.categoryId ?? 'uncategorized'} style={styles.row}>
              <Text style={styles.label} numberOfLines={1}>
                {categoryLabel(share.categoryId, categories) || 'Sans catégorie'}
              </Text>
              <Text style={styles.amount}>{formatMoneyMGA(share.amountMGA)}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {gap: 8},
  line: {color: '#0A2540'},
  top: {gap: 6, marginTop: 4},
  heading: {color: '#0A2540', fontWeight: '700'},
  row: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8},
  label: {flex: 1, color: '#0A2540'},
  amount: {color: '#0A2540', fontWeight: '600'},
});
