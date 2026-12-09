import React from 'react';
import { View, StyleSheet, TouchableOpacity, Text } from 'react-native';
import { RoadmapNodeDTO } from '../../types/model/roadmap';
import { ThemeColor } from '../../constants/colors';

interface RoadmapNodeItemProps {
  node: RoadmapNodeDTO;
  index: number;
  onPress?: () => void;
}

function getStatusColor(status: 'locked' | 'unlocked' | 'completed'): string {
  switch (status) {
    case 'completed':
      return ThemeColor.secondary;
    case 'unlocked':
      return '#4CAF50';
    case 'locked':
      return '#CCCCCC';
    default:
      return '#999999';
  }
}

function getStatusLabel(status: 'locked' | 'unlocked' | 'completed'): string {
  switch (status) {
    case 'completed':
      return 'Complété';
    case 'unlocked':
      return 'Débloqué';
    case 'locked':
      return 'Verrouillé';
    default:
      return status;
  }
}

export default function RoadmapNodeItem({ node, index, onPress }: RoadmapNodeItemProps) {
  const statusColor = getStatusColor(node.status);
  const statusLabel = getStatusLabel(node.status);
  const isCompleted = node.status === 'completed';

  return (
    <TouchableOpacity 
      style={styles.container}
      onPress={onPress}
      activeOpacity={0.7}
    >
      {/* Order circle */}
      <View style={[styles.orderCircle, { borderColor: statusColor, backgroundColor: isCompleted ? statusColor : 'transparent' }]}>
        <Text style={[styles.orderText, { color: isCompleted ? '#FFFFFF' : statusColor }]}>
          {index + 1}
        </Text>
      </View>

      {/* Vertical line (not on last item) */}
      {/* We'll handle this in the parent component */}

      {/* Content */}
      <View style={styles.content}>
        <Text style={[styles.title, isCompleted && styles.completedTitle]}>
          {node.title}
        </Text>
        
        {node.description && (
          <Text style={styles.description} numberOfLines={2}>
            {node.description}
          </Text>
        )}

        <View style={styles.statusBadge}>
          <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
          <Text style={styles.statusText}>{statusLabel}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 0,
  },
  orderCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  orderText: {
    fontSize: 14,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
    color: ThemeColor.primary,
    marginBottom: 4,
  },
  completedTitle: {
    textDecorationLine: 'line-through',
    color: '#999999',
  },
  description: {
    fontSize: 13,
    color: '#7C7C7C',
    marginBottom: 8,
    lineHeight: 16,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: '#F5F5F5',
    borderRadius: 4,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 12,
    color: '#666666',
    fontWeight: '500',
  },
});
