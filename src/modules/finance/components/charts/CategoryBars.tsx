import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';
import type {FinanceCategory} from '../../domain/categories';
import {categoryLabel} from '../../domain/categories';
import type {CategoryShare} from '../../domain/reports';
import {formatMoneyMGA} from '../../format-finance';

type Props = {
  shares: CategoryShare[];
  categories: FinanceCategory[];
};

// Barres horizontales des dépenses d’un cycle par catégorie, du plus fort au plus faible montant.
export default function CategoryBars({shares, categories}: Props) {
  if (shares.length === 0) {
    return <Text style={styles.muted}>Aucune dépense sur ce cycle.</Text>;
  }
  return (
    <View style={styles.list}>
      {shares.map(share => {
        const label = categoryLabel(share.categoryId, categories) || 'Sans catégorie';
        const percent = Math.round(share.share * 100);
        return (
          <View
            key={share.categoryId ?? 'uncategorized'}
            accessible
            accessibilityLabel={`${label} : ${formatMoneyMGA(share.amountMGA)}, ${percent} %`}
            style={styles.item}>
            <View style={styles.line}>
              <Text style={styles.label} numberOfLines={2}>{label}</Text>
              <Text style={styles.amount}>{formatMoneyMGA(share.amountMGA)}</Text>
            </View>
            <View style={styles.line}>
              <View style={styles.track}>
                <View style={[styles.fill, {width: `${Math.min(100, percent)}%`}]} />
              </View>
              <Text style={styles.percent}>{percent}{'\u00a0'}%</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {gap: 12},
  item: {gap: 4},
  line: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8},
  label: {flex: 1, color: '#0A2540'},
  amount: {color: '#0A2540', fontWeight: '600'},
  track: {flex: 1, height: 8, borderRadius: 4, backgroundColor: '#E9EEF3', overflow: 'hidden'},
  fill: {height: 8, borderRadius: 4, backgroundColor: '#B3261E'},
  percent: {width: 44, textAlign: 'right', color: '#687887'},
  muted: {color: '#687887'},
});
