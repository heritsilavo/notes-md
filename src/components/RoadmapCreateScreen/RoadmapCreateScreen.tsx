import React, { useState } from 'react';
import { View, StyleSheet, SafeAreaView, TouchableOpacity, Text, TextInput, ScrollView, Alert } from 'react-native';
import { NavigationProp, ParamListBase, RouteProp } from '@react-navigation/native';
import { EnumRouteNames } from '../../types/enum-route-names';
import { RootStackParamList } from '../../types/root-stack-param-list';
import { ThemeColor } from '../../constants/colors';
import { WatermelonRoadmapService } from '../../services/watermelon-roadmap-service';

type RoadmapCreateRouteProp = RouteProp<RootStackParamList, EnumRouteNames.ROADMAP_CREATE>;

interface RoadmapCreateScreenProps {
    route: RoadmapCreateRouteProp;
    navigation: NavigationProp<ParamListBase>;
}

export default function RoadmapCreateScreen({ route, navigation }: RoadmapCreateScreenProps) {
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleGoBack = () => {
        navigation.goBack();
    };

    const handleCreate = async () => {
        if (!title.trim()) {
            Alert.alert('Validation', 'Le titre est obligatoire');
            return;
        }

        try {
            setIsLoading(true);
            const newRoadmap = await WatermelonRoadmapService.create({
                title: title.trim(),
                description: description.trim() || undefined
            });

            // Navigate to detail screen with the newly created roadmap
            navigation.navigate(EnumRouteNames.ROADMAP_DETAIL, {
                roadmapId: newRoadmap.id,
                roadmap: newRoadmap
            });
        } catch (error) {
            console.error('Error creating roadmap:', error);
            Alert.alert('Erreur', 'Impossible de créer la roadmap');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={handleGoBack}>
                    <Text style={styles.backButton}>← Retour</Text>
                </TouchableOpacity>
                <Text style={styles.title}>Créer une roadmap</Text>
                <View style={{ width: 50 }} />
            </View>

            <ScrollView
                style={styles.scrollContainer}
                showsVerticalScrollIndicator={false}
            >
                {/* Title Input */}
                <View style={styles.section}>
                    <Text style={styles.label}>Titre *</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Entrez le titre de votre roadmap"
                        placeholderTextColor="#7C7C7C"
                        value={title}
                        onChangeText={setTitle}
                        editable={!isLoading}
                    />
                </View>

                {/* Description Input */}
                <View style={styles.section}>
                    <Text style={styles.label}>Description</Text>
                    <TextInput
                        style={[styles.input, styles.descriptionInput]}
                        placeholder="Entrez une description (optionnel)"
                        placeholderTextColor="#7C7C7C"
                        value={description}
                        onChangeText={setDescription}
                        multiline
                        numberOfLines={4}
                        editable={!isLoading}
                    />
                </View>

                {/* Info */}
                <View style={styles.infoBox}>
                    <Text style={styles.infoText}>
                        Vous pourrez ajouter des étapes (nodes) après la création de la roadmap.
                    </Text>
                </View>
            </ScrollView>

            {/* Action Buttons */}
            <View style={styles.footer}>
                <TouchableOpacity
                    style={[styles.button, styles.cancelButton]}
                    onPress={handleGoBack}
                    disabled={isLoading}
                >
                    <Text style={styles.cancelButtonText}>Annuler</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.button, styles.createButton, isLoading && styles.disabledButton]}
                    onPress={handleCreate}
                    disabled={isLoading}
                >
                    <Text style={styles.createButtonText}>
                        {isLoading ? 'Création...' : 'Créer'}
                    </Text>
                </TouchableOpacity>
            </View>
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
        paddingVertical: 20,
    },
    section: {
        paddingHorizontal: 20,
        marginBottom: 24,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: ThemeColor.primary,
        marginBottom: 8,
    },
    input: {
        borderWidth: 1,
        borderColor: '#E8E8E8',
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 12,
        fontSize: 14,
        color: ThemeColor.primary,
        backgroundColor: '#FAFAFA',
    },
    descriptionInput: {
        textAlignVertical: 'top',
        paddingVertical: 12,
    },
    infoBox: {
        marginHorizontal: 20,
        paddingHorizontal: 12,
        paddingVertical: 12,
        backgroundColor: '#F0F0F0',
        borderRadius: 6,
        borderLeftWidth: 3,
        borderLeftColor: ThemeColor.secondary,
    },
    infoText: {
        fontSize: 13,
        color: '#7C7C7C',
        lineHeight: 18,
    },
    footer: {
        flexDirection: 'row',
        gap: 12,
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderTopWidth: 1,
        borderTopColor: '#E8E8E8',
    },
    button: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
    },
    cancelButton: {
        backgroundColor: '#E8E8E8',
    },
    cancelButtonText: {
        fontSize: 14,
        fontWeight: '600',
        color: ThemeColor.primary,
    },
    createButton: {
        backgroundColor: ThemeColor.secondary,
    },
    createButtonText: {
        fontSize: 14,
        fontWeight: '600',
        color: ThemeColor.primary,
    },
    disabledButton: {
        opacity: 0.6,
    },
});
