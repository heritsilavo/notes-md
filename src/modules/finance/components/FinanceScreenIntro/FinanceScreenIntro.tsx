import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Button, Icon, Text} from 'react-native-paper';
import {ThemeColor} from '../../../../constants/colors';

type Props = {
  text: string;
  action?: {label: string; onPress: () => void};
};

// Carte d'aide courte affichée sous le titre d'un écran Finance.
export default function FinanceScreenIntro({text, action}: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Icon source="information-outline" size={20} color={ThemeColor.primary} />
        <Text variant="bodyMedium" style={styles.text} accessibilityRole="text">{text}</Text>
      </View>
      {action ? (
        <Button compact mode="text" onPress={action.onPress} style={styles.action}>
          {action.label}
        </Button>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {backgroundColor: '#EAF1FB', borderRadius: 14, padding: 12},
  row: {flexDirection: 'row', alignItems: 'flex-start', gap: 8},
  text: {flex: 1, color: '#1F3A5A'},
  action: {alignSelf: 'flex-start', marginTop: 4},
});
