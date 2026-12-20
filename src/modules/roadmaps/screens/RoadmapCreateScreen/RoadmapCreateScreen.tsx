import {SafeAreaView} from 'react-native-safe-area-context';
import React, {useRef, useState} from 'react';
import {
  View,
  TouchableOpacity,
  Text,
  TextInput,
  ScrollView,
  Alert,
} from 'react-native';
import {
  NavigationProp,
  ParamListBase,
  RouteProp,
  StackActions,
} from '@react-navigation/native';
import {EnumRouteNames} from '../../../../types/enum-route-names';
import {RootStackParamList} from '../../../../types/root-stack-param-list';
import {ui} from '../../roadmapStyles';
import {WatermelonRoadmapService} from '../../../../services/watermelon-roadmap-service';

type RoadmapCreateRouteProp = RouteProp<
  RootStackParamList,
  EnumRouteNames.ROADMAP_CREATE
>;

interface RoadmapCreateScreenProps {
  route: RoadmapCreateRouteProp;
  navigation: NavigationProp<ParamListBase>;
}

export default function RoadmapCreateScreen({
  route,
  navigation,
}: RoadmapCreateScreenProps) {
  const edit = route.params?.edit;
  const [title, setTitle] = useState(edit?.title ?? '');
  const [description, setDescription] = useState(edit?.description ?? '');
  const [isLoading, setIsLoading] = useState(false);

  const saving = useRef(false);

  const handleGoBack = () => {
    if (!saving.current) navigation.goBack();
  };

  const handleCreate = async () => {
    if (saving.current) return;
    if (!title.trim()) {
      Alert.alert('Validation', 'Le titre est obligatoire');
      return;
    }

    try {
      saving.current = true;
      setIsLoading(true);
      if (edit) {
        await WatermelonRoadmapService.update(edit.id, {
          title: title.trim(),
          description: description.trim(),
        });
        if (navigation.isFocused()) navigation.goBack();
        return;
      }
      const newRoadmap = await WatermelonRoadmapService.create({
        title: title.trim(),
        description: description.trim() || undefined,
      });

      if (!navigation.isFocused()) return;
      navigation.dispatch(
        StackActions.replace(EnumRouteNames.ROADMAP_DETAIL, {
          roadmapId: newRoadmap.id,
        }),
      );
    } catch {
      saving.current = false;
      if (!navigation.isFocused()) return;
      Alert.alert('Erreur', 'Impossible d’enregistrer la roadmap');
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={ui.page}>
      <View style={ui.header}>
        <TouchableOpacity disabled={isLoading} onPress={handleGoBack}>
          <Text style={ui.back}>‹ Mes roadmaps</Text>
        </TouchableOpacity>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled">
        <View style={ui.hero}>
          <Text style={ui.title}>
            {edit ? 'Modifier la roadmap' : 'Nouvelle roadmap'}
          </Text>
          <Text style={ui.sub}>
            {edit
              ? 'Vos étapes et votre progression seront conservées.'
              : 'Quel objectif souhaitez-vous atteindre ?'}
          </Text>
        </View>
        <View style={ui.body}>
          <Text style={ui.label}>TITRE</Text>
          <TextInput
            accessibilityLabel="Titre"
            style={ui.input}
            value={title}
            onChangeText={setTitle}
            editable={!isLoading}
            placeholder="Ex. Apprendre Salesforce"
            placeholderTextColor="#66788B"
          />
          <Text style={ui.label}>DESCRIPTION · FACULTATIF</Text>
          <TextInput
            accessibilityLabel="Description"
            style={[ui.input, {minHeight: 140, textAlignVertical: 'top'}]}
            multiline
            value={description}
            onChangeText={setDescription}
            editable={!isLoading}
            placeholder="Précisez votre objectif…"
            placeholderTextColor="#66788B"
          />
          <TouchableOpacity
            style={ui.cta}
            disabled={isLoading}
            onPress={handleCreate}>
            <Text style={ui.action}>
              {isLoading
                ? 'Enregistrement…'
                : edit
                ? 'Enregistrer'
                : 'Créer la roadmap'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
