import React, {useState} from 'react';
import {StyleSheet, View} from 'react-native';
import Svg, {Line, Rect, Text as SvgText} from 'react-native-svg';
import {Text} from 'react-native-paper';
import type {CycleFlow} from '../../domain/reports';
import type {PayCycleKey} from '../../domain/types';
import {formatMoneyMGA} from '../../format-finance';

const INCOME_COLOR = '#2E7D32';
const EXPENSE_COLOR = '#B3261E';
const NET_COLOR = '#0A2540';
const HIGHLIGHT_COLOR = '#E3EAF3';
const MUTED_COLOR = '#687887';
const AXIS_COLOR = '#DCE3EA';
const CHART_HEIGHT = 170;
const LABEL_HEIGHT = 22;

type Props = {
  flows: CycleFlow[];
  selectedCycle: PayCycleKey;
};

// Montant court pour les cellules étroites : 350 000 -> "350 k", 1 250 000 -> "1,3 M".
function compactAmount(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  const absolute = Math.abs(amount);
  if (absolute >= 1_000_000) {
    return `${sign}${(absolute / 1_000_000).toFixed(1).replace('.', ',')} M`;
  }
  if (absolute >= 1_000) {
    return `${sign}${Math.round(absolute / 1_000)} k`;
  }
  return `${sign}${Math.round(absolute)}`;
}

// Barres groupées revenus / dépenses par cycle de paie, dessinées en SVG et dimensionnées sur la largeur disponible.
export default function FinanceBarChart({flows, selectedCycle}: Props) {
  const [width, setWidth] = useState(0);
  const max = Math.max(0, ...flows.flatMap(flow => [flow.incomeMGA, flow.expenseMGA]));
  const plotHeight = CHART_HEIGHT - LABEL_HEIGHT;
  const scale = max > 0 ? plotHeight / max : 0;
  const slot = flows.length > 0 ? width / flows.length : 0;
  const barWidth = Math.max(4, Math.min(16, slot * 0.3));
  const gap = 3;

  const summary = flows
    .map(flow => `${flow.label} : revenus ${formatMoneyMGA(flow.incomeMGA)}, dépenses ${formatMoneyMGA(flow.expenseMGA)}, net ${formatMoneyMGA(flow.netMGA)}`)
    .join('. ');

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Revenus et dépenses sur ${flows.length} cycles de paie. ${summary}.`}
      style={styles.container}>
      <View style={styles.chart} onLayout={event => setWidth(event.nativeEvent.layout.width)}>
        {width > 0 ? (
          <Svg width={width} height={CHART_HEIGHT}>
            {flows.map((flow, index) => {
              const x = index * slot;
              const center = x + slot / 2;
              const selected = flow.cycle === selectedCycle;
              const incomeHeight = flow.incomeMGA * scale;
              const expenseHeight = flow.expenseMGA * scale;
              return (
                <React.Fragment key={flow.cycle}>
                  {selected ? (
                    <Rect x={x + 2} y={0} width={Math.max(0, slot - 4)} height={plotHeight} rx={8} fill={HIGHLIGHT_COLOR} />
                  ) : null}
                  <Rect
                    x={center - barWidth - gap / 2}
                    y={plotHeight - incomeHeight}
                    width={barWidth}
                    height={incomeHeight}
                    rx={3}
                    fill={INCOME_COLOR}
                  />
                  <Rect
                    x={center + gap / 2}
                    y={plotHeight - expenseHeight}
                    width={barWidth}
                    height={expenseHeight}
                    rx={3}
                    fill={EXPENSE_COLOR}
                  />
                  <SvgText
                    x={center}
                    y={CHART_HEIGHT - 6}
                    fontSize={11}
                    textAnchor="middle"
                    fontWeight={selected ? 'bold' : 'normal'}
                    fill={selected ? NET_COLOR : MUTED_COLOR}>
                    {flow.shortLabel}
                  </SvgText>
                </React.Fragment>
              );
            })}
            <Line x1={0} x2={width} y1={plotHeight} y2={plotHeight} stroke={AXIS_COLOR} strokeWidth={1} />
          </Svg>
        ) : null}
      </View>

      <View style={styles.legend}>
        <LegendItem color={INCOME_COLOR} label="Revenus" />
        <LegendItem color={EXPENSE_COLOR} label="Dépenses" />
      </View>

      <Text variant="labelSmall" style={styles.muted}>Net (revenus − dépenses)</Text>
      <View style={styles.netRow}>
        {flows.map(flow => (
          <View key={flow.cycle} style={styles.netCell}>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[
                styles.netText,
                {color: flow.netMGA < 0 ? EXPENSE_COLOR : NET_COLOR},
                flow.cycle === selectedCycle ? styles.netSelected : null,
              ]}>
              {compactAmount(flow.netMGA)}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function LegendItem({color, label}: {color: string; label: string}) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendSwatch, {backgroundColor: color}]} />
      <Text variant="labelSmall" style={styles.muted}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {gap: 8},
  chart: {width: '100%', height: CHART_HEIGHT},
  legend: {flexDirection: 'row', gap: 16, flexWrap: 'wrap'},
  legendItem: {flexDirection: 'row', alignItems: 'center', gap: 6},
  legendSwatch: {width: 10, height: 10, borderRadius: 3},
  muted: {color: MUTED_COLOR},
  netRow: {flexDirection: 'row'},
  netCell: {flex: 1, alignItems: 'center'},
  netText: {fontSize: 11, color: NET_COLOR},
  netSelected: {fontWeight: '700'},
});
