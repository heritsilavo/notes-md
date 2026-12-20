import React from 'react';
import {StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {RoadmapNodeDTO} from '../../../../types/model/roadmap';
import {ui, ink, gold, green} from '../../roadmapStyles';

const states = {
  locked: {
    label: 'À faire',
    next: 'Commencer',
    color: '#536981',
    fill: '#E3EAF2',
  },
  unlocked: {label: 'En cours', next: 'Terminer', color: ink, fill: gold},
  completed: {
    label: 'Terminée',
    next: 'Recommencer',
    color: green,
    fill: '#D7F5EA',
  },
};
interface Props {
  node: RoadmapNodeDTO;
  index: number;
  right: boolean;
  onPress?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  prerequisites?: string[];
  compact?: boolean;
}
export default function RoadmapNodeItem({node, index, right, onPress, onEdit, onDelete, prerequisites, compact}: Props) {
  const state = states[node.status];
  return (
    <View style={[styles.stop, right && styles.reverse, compact && styles.compact]}>
      <View style={[styles.marker, compact && styles.centeredMarker, {backgroundColor: state.fill}]}>
        <Text style={[styles.number, {color: state.color}]}>
          {node.status === 'completed'
            ? '✓'
            : String(index + 1).padStart(2, '0')}
        </Text>
      </View>
      <View style={[styles.box, compact && styles.compactBox, node.status === 'unlocked' && styles.active]}>
        <Text style={[styles.status, {color: state.color}]}>{state.label}</Text>
        <Text style={styles.name}>{node.title}</Text>
        {!!node.description && <Text style={ui.text}>{node.description}</Text>}
        {!!prerequisites?.length && <Text style={styles.prerequisites}>Après {prerequisites.join(' et ')}</Text>}
        <TouchableOpacity accessibilityRole="button" disabled={!onPress} onPress={onPress}>
          <Text style={styles.next}>{state.next} ›</Text>
        </TouchableOpacity>
        <View style={styles.actions}>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={'Modifier ' + node.title}
            disabled={!onEdit} onPress={onEdit}><Text style={styles.action}>Modifier</Text></TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={'Supprimer ' + node.title}
            disabled={!onDelete} onPress={onDelete}><Text style={styles.action}>Supprimer</Text></TouchableOpacity>
        </View>
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  stop: {...ui.row},
  reverse: {flexDirection: 'row-reverse'},
  compact: {flexDirection: 'column', alignItems: 'stretch', gap: 6},
  compactBox: {flex: 0, minHeight: 154},
  marker: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 4,
    borderColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centeredMarker: {alignSelf: 'center'},
  number: {fontWeight: '800', fontSize: 19},
  box: {...ui.card, flex: 1, marginBottom: 0, padding: 14},
  active: {borderColor: gold, borderWidth: 2},
  name: {...ui.heading, fontSize: 17, marginVertical: 5},
  status: {fontSize: 12, fontWeight: '700', letterSpacing: 0.6},
  next: {color: '#385673', fontWeight: '600', fontSize: 13, marginTop: 4},
  prerequisites: {color: '#536981', fontSize: 12, marginTop: 6},
  actions: {flexDirection: 'row', gap: 20, marginTop: 12},
  action: {color: ink, fontWeight: '600', fontSize: 13},
});
