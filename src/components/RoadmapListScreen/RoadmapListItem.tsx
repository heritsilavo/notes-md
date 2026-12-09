import React from 'react';
import { View, StyleSheet, TouchableOpacity, Text } from 'react-native';
import { RoadmapDTO } from '../../types/model/roadmap';
import { ThemeColor } from '../../constants/colors';

interface RoadmapListItemProps {
  roadmap: RoadmapDTO;
  progress: number; // 0 to 100
  onPress: () => void;
}

export default function RoadmapListItem({ roadmap, progress, onPress }: RoadmapListItemProps) {
  return (
    <TouchableOpacity style={styles.container} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.content}>
        <Text style={styles.title} numberOfLines={1}>{roadmap.title}</Text>
        {roadmap.description && (
          <Text style={styles.description} numberOfLines={2}>{roadmap.description}</Text>
        )}
        
        <View style={styles.progressContainer}>
          <View style={styles.progressBarBackground}>
            <View 
              style={[
                styles.progressBarFill,
                { width: `${Math.min(progress, 100)}%` }
              ]}
            />
          </View>
          <Text style={styles.progressText}>{Math.round(progress)}%</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 8,
    borderWidth: 1,
    borderColor: '#E8E8E8',
  },
  content: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: ThemeColor.primary,
    marginBottom: 4,
  },
  description: {
    fontSize: 13,
    color: '#7C7C7C',
    marginBottom: 12,
    lineHeight: 18,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  progressBarBackground: {
    flex: 1,
    height: 6,
    backgroundColor: '#E8E8E8',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: ThemeColor.secondary,
    borderRadius: 3,
  },
  progressText: {
    fontSize: 12,
    color: ThemeColor.primary,
    fontWeight: '500',
    minWidth: 35,
    textAlign: 'right',
  },
});
