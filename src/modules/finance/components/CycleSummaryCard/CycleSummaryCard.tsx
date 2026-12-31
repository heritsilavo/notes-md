import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';
import {ThemeColor} from '../../../../constants/colors';
import type {CycleBudgetOverview} from '../../domain/cycle-budgets';
import {formatMoneyMGA} from '../../format-finance';

type Props = {overview: CycleBudgetOverview; children?: React.ReactNode};

function paceText(overview: CycleBudgetOverview): string {
  if (overview.daysLeft === 0) {
    return 'Cycle terminé.';
  }
  const days = `${overview.daysLeft} jour${overview.daysLeft > 1 ? 's' : ''}`;
  return overview.perDayMGA === null
    ? `Tes enveloppes sont épuisées, il reste ${days} dans ce cycle.`
    : `Environ ${formatMoneyMGA(overview.perDayMGA)} par jour pendant ${days}.`;
}

// Chiffre principal du cycle : ce qui reste à dépenser dans les enveloppes, et à quel rythme.
export default function CycleSummaryCard({overview, children}: Props) {
  const hasEnvelopes = overview.envelopes.length > 0;
  const exceeded = overview.remainingMGA < 0;
  const used = overview.allocatedMGA > 0
    ? Math.min(100, (overview.coveredSpentMGA / overview.allocatedMGA) * 100)
    : 0;
  return (
    <View style={styles.card}>
      <Text variant="labelLarge" style={styles.soft}>
        {!hasEnvelopes ? 'Dépensé sur ce cycle' : exceeded ? 'Enveloppes dépassées de' : 'Reste dans tes enveloppes'}
      </Text>
      <Text variant="headlineLarge" style={styles.amount}>
        {formatMoneyMGA(hasEnvelopes ? Math.abs(overview.remainingMGA) : overview.expenseMGA)}
      </Text>
      {hasEnvelopes ? (
        <>
          <View style={styles.track}>
            <View style={[styles.fill, {width: `${used}%`}, exceeded && styles.fillExceeded]} />
          </View>
          <Text variant="bodySmall" style={styles.soft}>
            {formatMoneyMGA(overview.coveredSpentMGA)} dépensés sur {formatMoneyMGA(overview.allocatedMGA)}
          </Text>
          <Text variant="bodyMedium" style={styles.pace}>{paceText(overview)}</Text>
          {overview.uncoveredMGA > 0 ? (
            <Text variant="bodySmall" style={styles.soft}>
              + {formatMoneyMGA(overview.uncoveredMGA)} dépensés hors enveloppe
            </Text>
          ) : null}
        </>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {borderRadius: 20, backgroundColor: ThemeColor.primary, padding: 20, gap: 8},
  soft: {color: '#D5DFEA'},
  amount: {color: '#FFFFFF', fontWeight: '700'},
  pace: {color: ThemeColor.secondary, fontWeight: '700'},
  track: {height: 10, borderRadius: 5, backgroundColor: '#2C4763', overflow: 'hidden'},
  fill: {height: 10, borderRadius: 5, backgroundColor: ThemeColor.secondary},
  fillExceeded: {backgroundColor: '#FF8A7A'},
});
