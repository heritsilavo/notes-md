import React, { useCallback, useEffect, useState } from 'react';
import { View, StyleSheet, SafeAreaView, TouchableOpacity, Text, ScrollView, Alert } from 'react-native';
import { NavigationProp, ParamListBase, RouteProp, useFocusEffect } from '@react-navigation/native';
import { EnumRouteNames } from '../../types/enum-route-names';
import { RootStackParamList } from '../../types/root-stack-param-list';
import { RoadmapNodeDTO } from '../../types/model/roadmap';
import { ThemeColor } from '../../constants/colors';
import { WatermelonRoadmapNodeService } from '../../services/watermelon-roadmap-node-service';
import RoadmapNodeItem from './RoadmapNodeItem';
import Loading from '../Loading/Loading';
import { Portal, Dialog, Button, Text as PaperText, TextInput } from 'react-native-paper';

type RoadmapDetailRouteProp = RouteProp<RootStackParamList, EnumRouteNames.ROADMAP_DETAIL>;

interface RoadmapDetailScreenProps {
    route: RoadmapDetailRouteProp;
    navigation: NavigationProp<ParamListBase>;
}

export default function RoadmapDetailScreen({ route, navigation }: RoadmapDetailScreenProps) {
    const { roadmapId, roadmap } = route.params;
    const [nodes, setNodes] = useState<RoadmapNodeDTO[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [visible, setVisible] = useState(false);
    const [newNodeTitle, setNewNodeTitle] = useState('');
    const showDialog = () => setVisible(true);
    const hideDialog = () => setVisible(false);


    const loadNodes = useCallback(async () => {
        try {
            setIsLoading(true);
            const allNodes = await WatermelonRoadmapNodeService.getByRoadmapId(roadmapId);
            setNodes(allNodes);
        } catch (error) {
            console.error('Error loading nodes:', error);
        } finally {
            setIsLoading(false);
        }
    }, [roadmapId]);

    useEffect(() => {
        loadNodes();
    }, [loadNodes]);

    useFocusEffect(
        useCallback(() => {
            loadNodes();
        }, [loadNodes])
    );

    const handleGoBack = () => {
        navigation.goBack();
    };

    const handleAddNode = () => {
        setNewNodeTitle('');
        showDialog();
    };

    const handleConfirmAddNode = async () => {
        if (newNodeTitle && newNodeTitle.trim()) {
            try {
                await WatermelonRoadmapNodeService.create({
                    roadmapId,
                    title: newNodeTitle.trim(),
                    order: nodes.length,
                    status: 'locked'
                });
                hideDialog();
                await loadNodes();
            } catch (error) {
                console.error('Error creating node:', error);
                Alert.alert('Erreur', 'Impossible de créer l\'étape');
            }
        }
    };

    const handleToggleNodeStatus = async (node: RoadmapNodeDTO) => {
        try {
            await WatermelonRoadmapNodeService.toggleStatus(node);
            await loadNodes();
        } catch (error) {
            console.error('Error updating node status:', error);
        }
    };

    const completedCount = nodes.filter(n => n.status === 'completed').length;
    const progress = nodes.length > 0 ? (completedCount / nodes.length) * 100 : 0;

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
                <View style={{ flex: 1, marginHorizontal: 16 }}>
                    <Text style={styles.roadmapTitle} numberOfLines={1}>{roadmap.title}</Text>
                </View>
                <View style={{ width: 50 }} />
            </View>

            <ScrollView
                style={styles.scrollContainer}
                showsVerticalScrollIndicator={false}
            >
                {/* Progress Section */}
                <View style={styles.progressSection}>
                    <View style={styles.progressInfo}>
                        <Text style={styles.progressLabel}>Progression</Text>
                        <Text style={styles.progressStats}>
                            {completedCount} / {nodes.length} complétés
                        </Text>
                    </View>

                    <View style={styles.progressBarBackground}>
                        <View
                            style={[
                                styles.progressBarFill,
                                { width: `${Math.min(progress, 100)}%` }
                            ]}
                        />
                    </View>
                    <Text style={styles.progressPercent}>{Math.round(progress)}%</Text>
                </View>

                {/* Description */}
                {roadmap.description && (
                    <View style={styles.descriptionSection}>
                        <Text style={styles.descriptionText}>{roadmap.description}</Text>
                    </View>
                )}

                {/* Nodes Timeline */}
                <View style={styles.nodesSection}>
                    <Text style={styles.sectionTitle}>Étapes ({nodes.length})</Text>

                    {nodes.length === 0 ? (
                        <View style={styles.emptyState}>
                            <Text style={styles.emptyText}>Aucune étape pour le moment</Text>
                            <Text style={styles.emptySubtext}>Appuyez sur le bouton + pour en ajouter</Text>
                        </View>
                    ) : (
                        <View style={styles.nodesList}>
                            {nodes.map((node, index) => (
                                <View key={node.id}>
                                    <RoadmapNodeItem
                                        node={node}
                                        index={index}
                                        onPress={() => handleToggleNodeStatus(node)}
                                    />
                                    {/* Vertical connector line (not on last item) */}
                                    {index < nodes.length - 1 && (
                                        <View style={styles.verticalLine} />
                                    )}
                                </View>
                            ))}
                        </View>
                    )}
                </View>

                {/* Spacing */}
                <View style={{ height: 80 }} />
            </ScrollView>

            {/* FAB - Add Node Button */}
            <TouchableOpacity
                style={styles.fab}
                onPress={handleAddNode}
            >
                <Text style={styles.fabText}>+</Text>
            </TouchableOpacity>

            {/* Modal */}
            <Portal>
                <Dialog visible={visible} onDismiss={hideDialog}>
                    <Dialog.Title>Ajouter une étape</Dialog.Title>
                    <Dialog.Content>
                        <TextInput
                            label="Titre de l'étape"
                            value={newNodeTitle}
                            onChangeText={setNewNodeTitle}
                            mode="outlined"
                            autoFocus
                            placeholder="Ex: Apprendre les bases"
                        />
                    </Dialog.Content>
                    <Dialog.Actions>
                        <Button onPress={hideDialog}>Annuler</Button>
                        <Button
                            onPress={handleConfirmAddNode}
                            disabled={!newNodeTitle.trim()}
                        >Créer</Button>
                    </Dialog.Actions>
                </Dialog>
            </Portal>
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
    roadmapTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: ThemeColor.primary,
    },
    scrollContainer: {
        flex: 1,
    },
    progressSection: {
        paddingHorizontal: 20,
        paddingVertical: 20,
        backgroundColor: '#F9F9F9',
        borderBottomWidth: 1,
        borderBottomColor: '#E8E8E8',
    },
    progressInfo: {
        marginBottom: 12,
    },
    progressLabel: {
        fontSize: 12,
        color: '#7C7C7C',
        textTransform: 'uppercase',
        fontWeight: '600',
        letterSpacing: 0.5,
        marginBottom: 4,
    },
    progressStats: {
        fontSize: 14,
        color: ThemeColor.primary,
        fontWeight: '500',
    },
    progressBarBackground: {
        height: 8,
        backgroundColor: '#E8E8E8',
        borderRadius: 4,
        overflow: 'hidden',
        marginBottom: 8,
    },
    progressBarFill: {
        height: '100%',
        backgroundColor: ThemeColor.secondary,
        borderRadius: 4,
    },
    progressPercent: {
        fontSize: 13,
        color: ThemeColor.primary,
        fontWeight: '600',
        textAlign: 'right',
    },
    descriptionSection: {
        paddingHorizontal: 20,
        paddingVertical: 16,
        backgroundColor: '#F5F5F5',
    },
    descriptionText: {
        fontSize: 14,
        color: '#333333',
        lineHeight: 20,
    },
    nodesSection: {
        paddingHorizontal: 20,
        paddingVertical: 20,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: ThemeColor.primary,
        marginBottom: 16,
    },
    nodesList: {
        paddingLeft: 20,
    },
    verticalLine: {
        position: 'absolute',
        left: 19,
        top: 40,
        width: 2,
        height: 12,
        backgroundColor: '#E8E8E8',
    },
    emptyState: {
        paddingVertical: 40,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyText: {
        fontSize: 15,
        color: '#999999',
        fontWeight: '500',
        marginBottom: 4,
    },
    emptySubtext: {
        fontSize: 13,
        color: '#CCCCCC',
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
