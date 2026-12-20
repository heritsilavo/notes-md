import React, {useState} from 'react';
import {Image, StyleSheet, TouchableOpacity} from 'react-native';
import {Menu} from 'react-native-paper';
import {EnumRouteNames} from '../../../types/enum-route-names';
import {ThemeColor} from '../../../constants/colors';
import {useAppModules} from '../AppModuleContext';

type Props = {
  navigation: any;
  currentApp: 'notes' | 'roadmaps';
};

export default function AppSwitcher({navigation, currentApp}: Props) {
  const [visible, setVisible] = useState(false);
  const modules = useAppModules();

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
            source={require('../../../../icons/generated/app-switcher-9dots.png')}
            style={styles.icon}
            resizeMode="contain"
          />
        </TouchableOpacity>
      }>
      {modules.map(module => (
        <Menu.Item
          key={module.id}
          title={module.label}
          leadingIcon={module.icon}
          disabled={currentApp === module.id}
          onPress={() => switchTo(module.entryRoute)}
        />
      ))}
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
