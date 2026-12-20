import React from 'react';
import {Text, View, TouchableOpacity, StyleSheet} from 'react-native';
import {RoadmapDTO} from '../../../../types/model/roadmap';
import {ui, ink, green, gold} from '../../roadmapStyles';

interface Props {
  roadmap: RoadmapDTO;
  progress: number;
  total: number;
  done: number;
  onPress: () => void;
  onEdit: () => void;
  onDelete: () => void;
}
export default function RoadmapListItem({
  roadmap,
  progress,
  total,
  done,
  onPress,
  onEdit,
  onDelete,
}: Props) {
  const finished = progress === 100;
  return (
    <View style={ui.card}>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityHint="Ouvrir le parcours"
        onPress={onPress}>
        <View style={ui.row}>
          <Text style={styles.name}>{roadmap.title}</Text>
          <Text style={styles.arrow}>›</Text>
        </View>
        {!!roadmap.description && (
          <Text numberOfLines={2} style={ui.text}>
            {roadmap.description}
          </Text>
        )}
        <View style={styles.stats}>
          <Text style={ui.text}>
            {total ? done + ' / ' + total + ' étapes' : 'Aucune étape'}
          </Text>
          <Text style={ui.action}>{Math.round(progress)} %</Text>
        </View>
        <View style={ui.track}>
          <View
            style={{
              height: 7,
              width: (progress + '%') as `${number}%`,
              backgroundColor: finished ? green : gold,
            }}
          />
        </View>
      </TouchableOpacity>
      <View style={styles.controls}>
        <TouchableOpacity
          accessibilityLabel={'Modifier ' + roadmap.title}
          onPress={onEdit}>
          <Text style={styles.edit}>Modifier</Text>
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityLabel={'Supprimer ' + roadmap.title}
          onPress={onDelete}>
          <Text style={styles.remove}>Supprimer</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  name: {...ui.heading, flex: 1},
  arrow: {color: ink, fontSize: 28},
  stats: {
    ...ui.row,
    justifyContent: 'space-between',
    marginTop: 18,
    marginBottom: 8,
  },
  controls: {
    ...ui.row,
    justifyContent: 'space-between',
    marginTop: 15,
    borderTopWidth: 1,
    borderColor: '#EDF1F6',
    marginBottom: -12,
  },
  edit: {...ui.action, fontSize: 14, paddingVertical: 14},
  remove: {color: '#B52C40', fontWeight: '600', paddingVertical: 14},
});
