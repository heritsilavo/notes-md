import React from 'react';
import {StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {WaitingActionDTO} from '../../../../types/model/waiting-action';
import {getWaitingActionNoteTitle, getWaitingActionStyle} from './waiting-action-presentation';

export default function WaitingActionCard({action, onPress}: {
  action: WaitingActionDTO;
  onPress: (action: WaitingActionDTO) => void;
}) {
  const presentation = getWaitingActionStyle(action.type_action);
  return (
    <TouchableOpacity style={styles.card} onPress={() => onPress(action)}>
      <View style={styles.header}>
        <Icon name={presentation.icon} size={24} color={presentation.color} />
        <Text style={[styles.type, {color: presentation.color}]}>{action.type_action}</Text>
        <Text style={styles.time}>{new Date(action.time).toLocaleString()}</Text>
      </View>
      <Text style={styles.title} numberOfLines={1}>{getWaitingActionNoteTitle(action)}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {backgroundColor: '#F5F5F5', borderRadius: 8, padding: 16, marginBottom: 12, elevation: 2},
  header: {flexDirection: 'row', alignItems: 'center', marginBottom: 8},
  type: {fontSize: 16, fontWeight: 'bold', marginLeft: 8, marginRight: 'auto'},
  time: {fontSize: 12, color: '#333333'},
  title: {fontSize: 14, color: '#333333'},
});
