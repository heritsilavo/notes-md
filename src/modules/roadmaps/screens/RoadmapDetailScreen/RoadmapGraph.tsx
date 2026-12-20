import React, {useState} from 'react';
import {LayoutChangeEvent, ScrollView, StyleSheet, Text, useWindowDimensions, View} from 'react-native';
import Svg, {Path} from 'react-native-svg';
import {RoadmapNodeDTO} from '../../../../types/model/roadmap';
import {green, ui} from '../../roadmapStyles';
import RoadmapNodeItem from './RoadmapNodeItem';

type Bounds = {x: number; y: number; width: number; height: number};

interface Props {
  levels: RoadmapNodeDTO[][];
  parents: ReadonlyMap<string, string[]>;
  saving: boolean;
  onStatus: (node: RoadmapNodeDTO) => void;
  onEdit: (node: RoadmapNodeDTO) => void;
  onDelete: (node: RoadmapNodeDTO) => void;
}

export default function RoadmapGraph({levels, parents, saving, onStatus, onEdit, onDelete}: Props) {
  const {width: screenWidth} = useWindowDimensions();
  const width = Math.max(screenWidth - 40, Math.max(...levels.map(level => level.length)) * 176);
  const [height, setHeight] = useState(0);
  const [levelY, setLevelY] = useState<Record<number, number>>({});
  const [rowY, setRowY] = useState<Record<number, number>>({});
  const [bounds, setBounds] = useState<Record<string, Bounds>>({});
  const nodeById = new Map(levels.flat().map(node => [node.id, node]));
  const position = new Map(levels.flatMap((level, index) => level.map(node => [node.id, index] as const)));

  const onLevelLayout = (index: number, event: LayoutChangeEvent) => {
    const y = event.nativeEvent.layout.y;
    setLevelY(current => current[index] === y ? current : {...current, [index]: y});
  };
  const onNodeLayout = (id: string, event: LayoutChangeEvent) => {
    const layout = event.nativeEvent.layout;
    setBounds(current => {
      const previous = current[id];
      if (previous && previous.x === layout.x && previous.y === layout.y &&
          previous.width === layout.width && previous.height === layout.height) return current;
      return {...current, [id]: layout};
    });
  };

  const edges = levels.flat().flatMap(node => (parents.get(node.id) ?? []).map(parentId => {
    const parent = bounds[parentId];
    const child = bounds[node.id];
    const parentLevel = position.get(parentId);
    const childLevel = position.get(node.id);
    if (!parent || !child || parentLevel === undefined || childLevel === undefined ||
        levelY[parentLevel] === undefined || levelY[childLevel] === undefined ||
        rowY[parentLevel] === undefined || rowY[childLevel] === undefined) return null;
    const x1 = parent.x + parent.width / 2;
    const y1 = levelY[parentLevel] + rowY[parentLevel] + parent.y + parent.height;
    const x2 = child.x + child.width / 2;
    const y2 = levelY[childLevel] + rowY[childLevel] + child.y;
    const middle = (y1 + y2) / 2;
    return <Path key={`${parentId}-${node.id}`}
      d={`M ${x1} ${y1} C ${x1} ${middle}, ${x2} ${middle}, ${x2} ${y2}`}
      stroke={nodeById.get(parentId)?.status === 'completed' ? green : '#9BAFC5'}
      strokeWidth={2.5} fill="none" />;
  }));

  return <ScrollView horizontal contentContainerStyle={styles.scroll}>
    <View style={{width}} onLayout={event => setHeight(event.nativeEvent.layout.height)}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg width={width} height={height}>{edges}</Svg>
      </View>
      {levels.map((level, index) => <View key={level[0].id}
        onLayout={event => onLevelLayout(index, event)} style={styles.level}>
        <Text style={styles.levelLabel}>{level.length > 1 ? 'Étapes parallèles' : 'Étape ' + (index + 1)}</Text>
        <View style={styles.row} onLayout={event => {
          const y = event.nativeEvent.layout.y;
          setRowY(current => current[index] === y ? current : {...current, [index]: y});
        }}>
          {level.map(node => <View key={node.id} style={styles.lane}
            onLayout={event => onNodeLayout(node.id, event)}>
            <RoadmapNodeItem node={node} index={node.order} right={false} compact
              prerequisites={parents.get(node.id)?.map(id => nodeById.get(id)?.title ?? id)}
              onPress={saving ? undefined : () => onStatus(node)}
              onEdit={saving ? undefined : () => onEdit(node)}
              onDelete={saving ? undefined : () => onDelete(node)} />
          </View>)}
        </View>
      </View>)}
    </View>
  </ScrollView>;
}

const styles = StyleSheet.create({
  scroll: {paddingBottom: 12},
  level: {marginBottom: 44},
  levelLabel: {...ui.label, marginBottom: 10},
  row: {flexDirection: 'row', alignItems: 'stretch'},
  lane: {flex: 1, paddingHorizontal: 4},
});
