import {SafeAreaView} from 'react-native-safe-area-context';
import React, {useRef, useEffect, useState} from 'react';
import {View, Alert, ScrollView, TouchableOpacity, Text} from 'react-native';
import {
  NavigationProp,
  ParamListBase,
  RouteProp,
  useIsFocused,
} from '@react-navigation/native';
import {EnumRouteNames} from '../../../../types/enum-route-names';
import {RootStackParamList} from '../../../../types/root-stack-param-list';
import {RoadmapDTO} from '../../../../types/model/roadmap';
import {ui} from '../../roadmapStyles';
import RoadmapListItem from './RoadmapListItem';
import {WatermelonRoadmapService} from '../../../../services/watermelon-roadmap-service';
import {WatermelonRoadmapNodeService} from '../../../../services/watermelon-roadmap-node-service';
import Loading from '../../../../components/Loading/Loading';
import RoadmapModal from '../../components/RoadmapModal';
import AppSwitcher from '../../../../app/modules/AppSwitcher/AppSwitcher';

type RoadmapListRouteProp = RouteProp<
  RootStackParamList,
  EnumRouteNames.ROADMAP_LIST
>;

interface RoadmapListScreenProps {
  route: RoadmapListRouteProp;
  navigation: NavigationProp<ParamListBase>;
}

interface RoadmapWithProgress extends RoadmapDTO {
  progress: number;
  total: number;
  done: number;
}

export default function RoadmapListScreen({
  navigation,
}: RoadmapListScreenProps) {
  const deleting = useRef(false);
  const [roadmaps, setRoadmaps] = useState<RoadmapWithProgress[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deletingRoad, setDeletingRoad] = useState<RoadmapWithProgress | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const focused = useIsFocused();
  useEffect(() => {
    if (!focused) return;
    let active = true;
    const loadRoadmaps = async () => {
      try {
        setFailed(false);
        setIsLoading(true);
        const allRoadmaps = await WatermelonRoadmapService.getAll();

        // Calculate progress for each roadmap
        const roadsWithProgress = await Promise.all(
          allRoadmaps.map(async roadmap => {
            const nodes = await WatermelonRoadmapNodeService.getByRoadmapId(
              roadmap.id,
            );
            const completedCount = nodes.filter(
              n => n.status === 'completed',
            ).length;
            const progress =
              nodes.length > 0 ? (completedCount / nodes.length) * 100 : 0;

            return {
              ...roadmap,
              total: nodes.length,
              done: completedCount,
              progress,
            };
          }),
        );

        if (active) setRoadmaps(roadsWithProgress);
      } catch {
        if (active) setFailed(true);
      } finally {
        if (active) setIsLoading(false);
      }
    };
    loadRoadmaps();
    return () => {
      active = false;
    };
  }, [focused, attempt]);

  const handleRoadmapPress = (roadmap: RoadmapWithProgress) => {
    navigation.navigate(EnumRouteNames.ROADMAP_DETAIL, {
      roadmapId: roadmap.id,
    });
  };

  const handleCreateRoadmap = () => {
    navigation.navigate(EnumRouteNames.ROADMAP_CREATE);
  };

  if (isLoading) {
    return <Loading />;
  }

  const confirmDelete = async () => {
    if (deleting.current || !deletingRoad) return;
    deleting.current = true;
    setDeleteBusy(true);
    try {
      await WatermelonRoadmapService.delete(deletingRoad.id);
      setRoadmaps(current => current.filter(item => item.id !== deletingRoad.id));
      setDeletingRoad(null);
    } catch {
      Alert.alert('Suppression impossible', 'Veuillez réessayer.');
    } finally {
      deleting.current = false;
      setDeleteBusy(false);
    }
  };
  return (
    <SafeAreaView style={ui.page}>
      <View style={ui.header}>
        <View style={ui.appHeaderRow}>
          <AppSwitcher navigation={navigation} currentApp="roadmaps" />
        </View>
      </View>
      <ScrollView>
        <View style={ui.hero}>
          <Text style={ui.title}>Mes roadmaps</Text>
          {!failed && (
            <Text style={ui.sub}>
              {roadmaps.length
                ? 'Terminées : ' +
                  roadmaps.filter(r => r.progress === 100).length +
                  ' / ' +
                  roadmaps.length
                : 'Organisez vos objectifs étape par étape.'}
            </Text>
          )}
        </View>
        <View style={ui.body}>
          {failed ? (
            <View style={ui.card}>
              <Text style={ui.heading}>Chargement impossible</Text>
              <TouchableOpacity
                style={ui.cta}
                onPress={() => setAttempt(v => v + 1)}>
                <Text style={ui.action}>Réessayer</Text>
              </TouchableOpacity>
            </View>
          ) : roadmaps.length === 0 ? (
            <View style={ui.card}>
              <Text style={ui.heading}>Votre premier parcours</Text>
              <Text style={ui.text}>
                Donnez un nom à votre objectif, puis ajoutez les étapes pour
                l’atteindre.
              </Text>
            </View>
          ) : (
            roadmaps.map(road => (
              <RoadmapListItem
                key={road.id}
                roadmap={road}
                progress={road.progress}
                done={road.done}
                total={road.total}
                onPress={() => handleRoadmapPress(road)}
                onEdit={() =>
                  navigation.navigate(EnumRouteNames.ROADMAP_CREATE, {
                    edit: {
                      id: road.id,
                      title: road.title,
                      description: road.description,
                    },
                  })
                }
                onDelete={() => setDeletingRoad(road)}
              />
            ))
          )}
        </View>
      </ScrollView>
      <View style={ui.footer}>
        <TouchableOpacity style={ui.cta} onPress={handleCreateRoadmap}>
          <Text style={ui.action}>＋ Nouvelle roadmap</Text>
        </TouchableOpacity>
      </View>
      <RoadmapModal visible={!!deletingRoad} title="Supprimer cette roadmap ?"
        onDismiss={() => setDeletingRoad(null)} onConfirm={confirmDelete}
        confirmLabel="Supprimer" destructive busy={deleteBusy}>
        <Text style={ui.text}>« {deletingRoad?.title} » et ses {deletingRoad?.total} étapes seront supprimées définitivement.</Text>
      </RoadmapModal>
    </SafeAreaView>
  );
}
