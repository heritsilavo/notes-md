import React, { useCallback, useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Text, SafeAreaView } from 'react-native';
import { NavigationProp, ParamListBase, RouteProp, useFocusEffect } from '@react-navigation/native';
import { EnumRouteNames } from '../../types/enum-route-names';
import { RootStackParamList } from '../../types/root-stack-param-list';
import { RoadmapDTO } from '../../types/model/roadmap';
import { ThemeColor } from '../../constants/colors';
import RoadmapListItem from './RoadmapListItem';
import { WatermelonRoadmapService } from '../../services/watermelon-roadmap-service';
import { WatermelonRoadmapNodeService } from '../../services/watermelon-roadmap-node-service';
import Loading from '../Loading/Loading';

type RoadmapListRouteProp = RouteProp<RootStackParamList, EnumRouteNames.ROADMAP_LIST>;

interface RoadmapListScreenProps {
  route: RoadmapListRouteProp;
  navigation: NavigationProp<ParamListBase>;
}

interface RoadmapWithProgress extends RoadmapDTO {
  progress: number;
}

export default function RoadmapListScreen({ route, navigation }: RoadmapListScreenProps) {
  const [roadmaps, setRoadmaps] = useState<RoadmapWithProgress[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadRoadmaps = useCallback(async () => {
    try {
      setIsLoading(true);
      const allRoadmaps = await WatermelonRoadmapService.getAll();

      // Calculate progress for each roadmap
      const roadsWithProgress = await Promise.all(
        allRoadmaps.map(async (roadmap) => {
          const nodes = await WatermelonRoadmapNodeService.getByRoadmapId(roadmap.id);
          const completedCount = nodes.filter(n => n.status === 'completed').length;
          const progress = nodes.length > 0 ? (completedCount / nodes.length) * 100 : 0;
          
          return {
            ...roadmap,
            progress
          };
        })
      );

      setRoadmaps(roadsWithProgress);
    } catch (error) {
      console.error('Error loading roadmaps:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRoadmaps();
  }, [loadRoadmaps]);

  useFocusEffect(
    useCallback(() => {
      loadRoadmaps();
    }, [loadRoadmaps])
  );

  const handleRoadmapPress = (roadmap: RoadmapWithProgress) => {
    navigation.navigate(EnumRouteNames.ROADMAP_DETAIL, {
      roadmapId: roadmap.id,
      roadmap
    });
  };

  const handleCreateRoadmap = () => {
    navigation.navigate(EnumRouteNames.ROADMAP_CREATE);
  };

  const handleGoBack = () => {
    navigation.goBack();
  };

  if (isLoading) {
    return <Loading />;
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleGoBack}>
          <Text style={styles.backButton}>← Retour</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Roadmaps</Text>
        <View style={{ width: 50 }} />
      </View>

      <ScrollView 
        style={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
      >
        {roadmaps.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>Aucune roadmap pour le moment</Text>
          </View>
        ) : (
          roadmaps.map(roadmap => (
            <RoadmapListItem
              key={roadmap.id}
              roadmap={roadmap}
              progress={roadmap.progress}
              onPress={() => handleRoadmapPress(roadmap)}
            />
          ))
        )}

        {/* Spacing */}
        <View style={{ height: 20 }} />
      </ScrollView>

      {/* FAB - Create Roadmap Button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={handleCreateRoadmap}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E8E8E8',
  },
  backButton: {
    color: ThemeColor.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: ThemeColor.primary,
  },
  scrollContainer: {
    flex: 1,
    paddingVertical: 8,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    color: '#7C7C7C',
    textAlign: 'center',
  },
  fab: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: ThemeColor.secondary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  fabText: {
    fontSize: 32,
    color: ThemeColor.primary,
    fontWeight: '600',
  },
});
