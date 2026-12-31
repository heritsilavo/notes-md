import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {Icon, Text} from 'react-native-paper';
import {ThemeColor} from '../../../../constants/colors';
import type {CycleEnvelope} from '../../domain/cycle-budgets';
import type {FinanceCategory} from '../../domain/categories';
import {categoryLabel, sameCategory} from '../../domain/categories';
import {formatMoneyMGA} from '../../format-finance';

type Props = {
  envelope: CycleEnvelope;
  categories: readonly FinanceCategory[];
  onPress?: () => void;
};

const NEAR_LIMIT_PERCENT = 80;

function statusOf(envelope: CycleEnvelope): {color: string; label: string} {
  if (envelope.exceeded) {
    return {color: '#B3261E', label: `Dépassée de ${formatMoneyMGA(-envelope.remainingMGA)}`};
  }
  if (envelope.usagePercent !== null && envelope.usagePercent >= NEAR_LIMIT_PERCENT) {
    return {color: '#9B3F00', label: `Presque épuisée : reste ${formatMoneyMGA(envelope.remainingMGA)}`};
  }
  return {color: '#2E7D32', label: `Reste ${formatMoneyMGA(envelope.remainingMGA)}`};
}

// Une enveloppe : catégorie, reste, et barre de consommation. L’état est écrit, pas seulement coloré.
export default function EnvelopeProgress({envelope, categories, onPress}: Props) {
  const {budget, spentMGA, usagePercent, exceeded} = envelope;
  const label = categoryLabel(budget.categoryId, categories);
  const category = categories.find(item => sameCategory(item.id, budget.categoryId));
  const status = statusOf(envelope);
  const width = exceeded ? 100 : Math.min(100, usagePercent ?? 0);
  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${label}. ${status.label}. ${formatMoneyMGA(spentMGA)} dépensés sur ${formatMoneyMGA(budget.allocatedMGA)}`}
      style={styles.container}>
      <View style={styles.icon}>
        <Icon source={category?.icon ?? 'tag-outline'} size={20} color={category?.color ?? ThemeColor.primary} />
      </View>
      <View style={styles.body}>
        <View style={styles.row}>
          <Text variant="titleSmall" numberOfLines={1} style={styles.label}>{label}</Text>
          <Text variant="bodySmall" style={styles.muted}>
            {formatMoneyMGA(spentMGA)} / {formatMoneyMGA(budget.allocatedMGA)}
          </Text>
        </View>
        <View style={styles.track}>
          <View style={[styles.fill, {width: `${width}%`, backgroundColor: status.color}]} />
        </View>
        <Text variant="bodySmall" style={{color: status.color}}>{status.label}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, minHeight: 48},
  icon: {width: 38, height: 38, borderRadius: 12, backgroundColor: '#EEF2F6', alignItems: 'center', justifyContent: 'center'},
  body: {flex: 1, gap: 5},
  row: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8},
  label: {flex: 1, color: ThemeColor.primary},
  muted: {color: '#687887'},
  track: {height: 8, borderRadius: 4, backgroundColor: '#E9EEF3', overflow: 'hidden'},
  fill: {height: 8, borderRadius: 4},
});
