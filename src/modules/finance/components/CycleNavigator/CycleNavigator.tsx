import React from 'react';
import {StyleSheet, View} from 'react-native';
import {IconButton, Text} from 'react-native-paper';
import {ThemeColor} from '../../../../constants/colors';
import {shiftPayCycleKey} from '../../domain/periods';
import {cycleLabel} from '../../domain/reports';
import type {PayCycleKey} from '../../domain/types';

type Props = {
  cycle: PayCycleKey;
  currentCycle: PayCycleKey;
  payDay: number;
  // Dernier cycle accessible.
  maxCycle: PayCycleKey;
  onChange: (cycle: PayCycleKey) => void;
};

function relativeLabel(cycle: PayCycleKey, current: PayCycleKey): string {
  if (cycle === current) {return 'Cycle en cours';}
  if (cycle === shiftPayCycleKey(current, 1)) {return 'Prochain cycle';}
  return cycle < current ? 'Cycle passé' : 'Cycle à venir';
}

export default function CycleNavigator({cycle, currentCycle, payDay, maxCycle, onChange}: Props) {
  return (
    <View style={styles.container}>
      <IconButton icon="chevron-left" accessibilityLabel="Cycle précédent" onPress={() => onChange(shiftPayCycleKey(cycle, -1))} />
      <View style={styles.label} accessibilityLiveRegion="polite">
        <Text variant="labelMedium" style={styles.muted}>{relativeLabel(cycle, currentCycle)}</Text>
        <Text variant="titleMedium" style={styles.dates}>{cycleLabel(cycle, payDay)}</Text>
      </View>
      <IconButton icon="chevron-right" accessibilityLabel="Cycle suivant" disabled={cycle >= maxCycle} onPress={() => onChange(shiftPayCycleKey(cycle, 1))} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 14},
  label: {flex: 1, alignItems: 'center'},
  muted: {color: '#687887'},
  dates: {color: ThemeColor.primary, fontWeight: '700', textAlign: 'center'},
});
