import React from 'react';
import {Text, TouchableOpacity} from 'react-native';
import {TextInput} from 'react-native-paper';
import {RoadmapNodeDTO} from '../../../../types/model/roadmap';
import RoadmapModal from '../../components/RoadmapModal';
import {ui} from '../../roadmapStyles';
import {StyleSheet} from 'react-native';

type RoadmapNodeEditorDialogProps = {
  visible: boolean;
  busy: boolean;
  title: string;
  confirmLabel: string;
  nodeTitle: string;
  description: string;
  nodes: RoadmapNodeDTO[];
  editingNodeId?: string;
  dependencies: string[];
  onDismiss: () => void;
  onConfirm: () => void;
  onTitleChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  onToggleDependency: (id: string) => void;
};

export default function RoadmapNodeEditorDialog({
  visible, busy, title, confirmLabel, nodeTitle, description, nodes,
  editingNodeId, dependencies, onDismiss, onConfirm, onTitleChange,
  onDescriptionChange, onToggleDependency,
}: RoadmapNodeEditorDialogProps) {
  return (
    <RoadmapModal visible={visible} onDismiss={onDismiss} title={title}
      onConfirm={onConfirm} confirmLabel={confirmLabel}
      confirmDisabled={!nodeTitle.trim()} busy={busy}>
      <TextInput label="Titre de l'étape" editable={!busy} value={nodeTitle}
        onChangeText={onTitleChange} mode="outlined" autoFocus
        placeholder="Ex: Apprendre les bases" />
      <TextInput label="Description" editable={!busy} value={description}
        onChangeText={onDescriptionChange} mode="outlined" multiline
        style={styles.field} />
      <Text style={styles.prerequisiteTitle}>Prérequis</Text>
      <Text style={ui.text}>Choisissez les étapes à terminer avant celle-ci.</Text>
      {nodes.filter(node => node.id !== editingNodeId).map(node => (
        <TouchableOpacity key={node.id} disabled={busy}
          onPress={() => onToggleDependency(node.id)} style={styles.choice}>
          <Text style={ui.text}>{dependencies.includes(node.id) ? '☑' : '☐'} {node.title}</Text>
        </TouchableOpacity>
      ))}
    </RoadmapModal>
  );
}

const styles = StyleSheet.create({
  field: {marginTop: 12},
  prerequisiteTitle: {...ui.heading, fontSize: 16, marginTop: 16},
  choice: {paddingVertical: 8},
});
