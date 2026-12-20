import React, {useState} from 'react';
import {Image, StyleSheet, TouchableOpacity} from 'react-native';
import {Menu} from 'react-native-paper';
import {EnumRouteNames} from '../../types/enum-route-names';
import {ThemeColor} from '../../constants/colors';

type Props = {
  navigation: any;
  currentApp: 'notes' | 'roadmaps';
};

export default function AppSwitcher({navigation, currentApp}: Props) {
  const [visible, setVisible] = useState(false);

  const switchTo = (route: EnumRouteNames) => {
    setVisible(false);
    navigation.navigate(route);
  };

  return (
    <Menu
      visible={visible}
      onDismiss={() => setVisible(false)}
      contentStyle={styles.menu}
      anchor={
        <TouchableOpacity
          onPress={() => setVisible(true)}
          style={styles.button}
          accessibilityRole="button"
          accessibilityLabel="Changer d’application"
          accessibilityHint="Choisir Notemd ou Roadmaps">
          <Image
            source={require('../../../icons/generated/app-switcher-9dots.png')}
            style={styles.icon}
            resizeMode="contain"
          />
        </TouchableOpacity>
      }>
      <Menu.Item
        title="Notemd · Notes"
        leadingIcon="notebook-outline"
        disabled={currentApp === 'notes'}
        onPress={() => switchTo(EnumRouteNames.HOME)}
      />
      <Menu.Item
        title="Roadmaps"
        leadingIcon="map-outline"
        disabled={currentApp === 'roadmaps'}
        onPress={() => switchTo(EnumRouteNames.ROADMAP_LIST)}
      />
    </Menu>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#DCE3EA',
  },
  icon: {
    width: 23,
    height: 23,
  },
  menu: {
    backgroundColor: ThemeColor.background,
    borderRadius: 16,
  },
});
