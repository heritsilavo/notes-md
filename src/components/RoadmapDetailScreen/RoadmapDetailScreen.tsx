import {SafeAreaView} from 'react-native-safe-area-context';
import React, {useEffect, useRef, useState} from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Text,
  ScrollView,
  Alert,
} from 'react-native';
import {
  NavigationProp,
  ParamListBase,
  RouteProp,
  useIsFocused,
} from '@react-navigation/native';
import {EnumRouteNames} from '../../types/enum-route-names';
import {RootStackParamList} from '../../types/root-stack-param-list';
import {WatermelonRoadmapService} from '../../services/watermelon-roadmap-service';
import {RoadmapDTO, RoadmapNodeDTO} from '../../types/model/roadmap';
import {ui, ink, gold, green} from '../roadmapStyles';
import {routeLevels} from './routeLevels';
import Svg, {Path} from 'react-native-svg';
import {WatermelonRoadmapNodeService} from '../../services/watermelon-roadmap-node-service';
import RoadmapNodeItem from './RoadmapNodeItem';
import Loading from '../Loading/Loading';
import {Button, TextInput} from 'react-native-paper';
import RoadmapModal from '../RoadmapModal';
import RoadmapGraph from './RoadmapGraph';

type RoadmapDetailRouteProp = RouteProp<
  RootStackParamList,
  EnumRouteNames.ROADMAP_DETAIL
>;

interface RoadmapDetailScreenProps {
  route: RoadmapDetailRouteProp;
  navigation: NavigationProp<ParamListBase>;
}

export default function RoadmapDetailScreen({
  route,
  navigation,
}: RoadmapDetailScreenProps) {
  const {roadmapId} = route.params;
  const [roadmap, setRoadmap] = useState<RoadmapDTO | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const writing = useRef(false);
  const [saving, setSaving] = useState(false);
  const [nodes, setNodes] = useState<RoadmapNodeDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [visible, setVisible] = useState(false);
  const [deletingNode, setDeletingNode] = useState<RoadmapNodeDTO | null>(null);
  const [newNodeTitle, setNewNodeTitle] = useState('');
  const [description, setDescription] = useState('');
  const [editing, setEditing] = useState<RoadmapNodeDTO | null>(null);
  const [dependencies, setDependencies] = useState<string[]>([]);
  const showDialog = () => setVisible(true);
  const hideDialog = () => {
    if (!writing.current) setVisible(false);
  };

  const focused = useIsFocused();
  useEffect(() => {
    if (!focused) return;
    let active = true;
    const load = async () => {
      setIsLoading(true);
      setFailed(false);
      try {
        const parent = await WatermelonRoadmapService.getById(roadmapId);
        if (!active) return;
        const steps = parent
          ? await WatermelonRoadmapNodeService.getByRoadmapId(roadmapId)
          : [];
        if (active) {
          setRoadmap(parent);
          setNodes(steps);
        }
      } catch {
        if (active) setFailed(true);
      } finally {
        if (active) setIsLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [focused, roadmapId, attempt]);

  const handleGoBack = () => {
    navigation.goBack();
  };

  const handleAddNode = () => {
    setNewNodeTitle('');
    setDescription('');
    setEditing(null);
    setDependencies(nodes.length ? [nodes[nodes.length - 1].id] : []);
    showDialog();
  };

  const handleEditNode = (node: RoadmapNodeDTO) => {
    setEditing(node);
    setNewNodeTitle(node.title);
    setDescription(node.description ?? '');
    const index = nodes.findIndex(item => item.id === node.id);
    setDependencies(node.dependencies ?? (index > 0 ? [nodes[index - 1].id] : []));
    showDialog();
  };

  const handleDeleteNode = (node: RoadmapNodeDTO) => {
    setDeletingNode(node);
  };

  const confirmDeleteNode = () => {
    if (!deletingNode) return;
    const node = deletingNode;
    return save(async () => {
        await WatermelonRoadmapNodeService.delete(node.id);
        setNodes(current => current.filter(item => item.id !== node.id).map(item => ({
          ...item,
          dependencies: item.dependencies?.filter(parent => parent !== node.id),
        })));
        setDeletingNode(null);
      }, 'Impossible de supprimer cette étape. Veuillez réessayer.');
  };

  const save = async (operation: () => Promise<void>, message: string) => {
    if (writing.current) return;
    writing.current = true;
    setSaving(true);
    try {
      await operation();
    } catch (error) {
      if (navigation.isFocused()) Alert.alert('Erreur',
        error instanceof Error && (error.message.startsWith('Les prérequis') ||
          error.message.startsWith('Prérequis') || error.message.startsWith('Terminez les prérequis'))
          ? error.message : message);
    } finally {
      writing.current = false;
      setSaving(false);
    }
  };

  const handleConfirmAddNode = () => {
    const title = newNodeTitle.trim();
    if (!title) return;
    return save(async () => {
      if (editing) {
        const updated = await WatermelonRoadmapNodeService.update(editing.id, {
          title, description: description.trim(), dependencies,
        });
        setNodes(current => current.map(item => item.id === updated.id ? updated : item));
      } else {
        const created = await WatermelonRoadmapNodeService.create({
          roadmapId, title, description: description.trim(), dependencies,
          status: 'locked',
        });
        setNodes(current => [...current, created]);
      }
      setVisible(false);
    }, 'Impossible d’enregistrer cette étape. Vérifiez les prérequis et réessayez.');
  };

  const handleToggleNodeStatus = (node: RoadmapNodeDTO) =>
    save(async () => {
      const updated = await WatermelonRoadmapNodeService.toggleStatus(node);
      setNodes(current =>
        current.map(item => (item.id === updated.id ? updated : item)),
      );
    }, 'Impossible de modifier le statut. Veuillez réessayer.');

  const completedCount = nodes.filter(n => n.status === 'completed').length;
  const progress = nodes.length > 0 ? (completedCount / nodes.length) * 100 : 0;

  if (isLoading) {
    return <Loading />;
  }

  if (failed || !roadmap) {
    return (
      <SafeAreaView style={ui.page}>
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>
            {failed
              ? 'Impossible de charger cette roadmap.'
              : 'Cette roadmap est introuvable.'}
          </Text>
          <Button onPress={() => setAttempt(value => value + 1)}>
            Réessayer
          </Button>
          <Button onPress={handleGoBack}>Retour</Button>
        </View>
      </SafeAreaView>
    );
  }

  const parents = new Map(nodes.map((node, index) => [
    node.id, node.dependencies ?? (index > 0 ? [nodes[index - 1].id] : []),
  ]));
  const levels = routeLevels(nodes, parents);
  const branching = levels.some(level => level.length > 1);
  return (
    <SafeAreaView style={ui.page}>
      <View style={ui.header}>
        <TouchableOpacity onPress={handleGoBack}>
          <Text style={ui.back}>‹ Mes roadmaps</Text>
        </TouchableOpacity>
      </View>
      <ScrollView>
        <View style={ui.hero}>
          <Text style={ui.title}>{roadmap.title}</Text>
          {!!roadmap.description && (
            <Text style={ui.sub}>{roadmap.description}</Text>
          )}
          <View style={styles.stats}>
            <Text style={styles.count}>
              {completedCount} / {nodes.length} étapes
            </Text>
            <Text style={styles.percent}>{Math.round(progress)} %</Text>
          </View>
          <View style={styles.track}>
            <View
              style={{
                height: 7,
                width: (progress + '%') as `${number}%`,
                backgroundColor: gold,
              }}
            />
          </View>
        </View>
        <View style={ui.body}>
          {!nodes.length ? (
            <View style={ui.card}>
              <Text style={ui.heading}>Par où commencer ?</Text>
              <Text style={ui.text}>
                Ajoutez une première étape à votre parcours.
              </Text>
            </View>
          ) : (
            <>
              <Text style={styles.start}>DÉPART</Text>
              {branching ? <RoadmapGraph levels={levels} parents={parents} saving={saving}
                onStatus={handleToggleNodeStatus} onEdit={handleEditNode}
                onDelete={handleDeleteNode} /> : levels.map((level, i) => (
                <View key={level[0].id}>
                  {level.length > 1 && <Text style={styles.branchLabel}>Étapes parallèles</Text>}
                  {i > 0 && !branching && (
                    <View pointerEvents="none" style={styles.link}>
                      <Svg
                        width="100%"
                        height="100%"
                        viewBox="0 0 100 44"
                        preserveAspectRatio="none">
                        <Path
                          d={
                            i % 2
                              ? 'M0 0 C0 40 100 4 100 44'
                              : 'M100 0 C100 40 0 4 0 44'
                          }
                          stroke={
                            levels[i - 1].every(n => n.status === 'completed')
                              ? green
                              : '#9BAFC5'
                          }
                          strokeWidth={2.5}
                          vectorEffect="non-scaling-stroke"
                          fill="none"
                        />
                      </Svg>
                    </View>
                  )}
                  {level.map(node => (
                    <RoadmapNodeItem
                      key={node.id}
                      node={node}
                      index={i}
                      right={i % 2 === 1}
                      onPress={
                        saving ? undefined : () => handleToggleNodeStatus(node)
                      }
                      onEdit={saving ? undefined : () => handleEditNode(node)}
                      onDelete={saving ? undefined : () => handleDeleteNode(node)}
                      prerequisites={parents.get(node.id)?.map(id => nodes.find(item => item.id === id)?.title ?? id)}
                    />
                  ))}
                </View>
              ))}
              <Text style={styles.finish}>
                {progress === 100 ? '✓  Objectif atteint' : 'ARRIVÉE'}
              </Text>
            </>
          )}
        </View>
      </ScrollView>
      <View style={ui.footer}>
        <TouchableOpacity
          style={ui.cta}
          disabled={saving}
          onPress={handleAddNode}>
          <Text style={ui.action}>＋ Ajouter une étape</Text>
        </TouchableOpacity>
      </View>
      <RoadmapModal visible={visible} onDismiss={hideDialog}
        title={editing ? 'Modifier l’étape' : 'Ajouter une étape'}
        onConfirm={handleConfirmAddNode} confirmLabel={editing ? 'Enregistrer' : 'Créer'}
        confirmDisabled={!newNodeTitle.trim()} busy={saving}>
            <TextInput
              label="Titre de l'étape"
              editable={!saving}
              value={newNodeTitle}
              onChangeText={setNewNodeTitle}
              mode="outlined"
              autoFocus
              placeholder="Ex: Apprendre les bases"
            />
            <TextInput
              label="Description"
              editable={!saving}
              value={description}
              onChangeText={setDescription}
              mode="outlined"
              multiline
              style={styles.field}
            />
            <Text style={styles.prerequisiteTitle}>Prérequis</Text>
            <Text style={ui.text}>Choisissez les étapes à terminer avant celle-ci.</Text>
            {nodes.filter(node => node.id !== editing?.id).map(node => (
              <TouchableOpacity key={node.id} disabled={saving}
                onPress={() => setDependencies(current => current.includes(node.id)
                  ? current.filter(id => id !== node.id) : [...current, node.id])}
                style={styles.choice}>
                <Text style={ui.text}>{dependencies.includes(node.id) ? '☑' : '☐'} {node.title}</Text>
              </TouchableOpacity>
            ))}
      </RoadmapModal>
      <RoadmapModal visible={!!deletingNode} onDismiss={() => setDeletingNode(null)}
        title="Supprimer cette étape ?" onConfirm={confirmDeleteNode}
        confirmLabel="Supprimer" destructive busy={saving}>
        <Text style={ui.text}>« {deletingNode?.title} » sera supprimée. Les étapes qui en dépendent perdront ce prérequis.</Text>
      </RoadmapModal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  emptyState: {...ui.card, margin: 20},
  emptyText: ui.text,
  stats: {
    ...ui.row,
    justifyContent: 'space-between',
    marginTop: 20,
    marginBottom: 8,
  },
  count: {color: 'white', fontSize: 14},
  percent: {color: gold, fontWeight: '800', fontSize: 20},
  track: {...ui.track, backgroundColor: '#36506B'},
  start: {...ui.label, color: ink, marginBottom: 10},
  finish: {...ui.label, textAlign: 'center', marginTop: 22},
  link: {height: 104, marginVertical: -30, marginHorizontal: 28},
  field: {marginTop: 12},
  prerequisiteTitle: {...ui.heading, fontSize: 16, marginTop: 16},
  choice: {paddingVertical: 8},
  branchLabel: {...ui.label, marginTop: 18, marginBottom: 10},
});
