import React, {useState} from 'react';
import {Image, StyleSheet, TouchableOpacity} from 'react-native';
import {Menu} from 'react-native-paper';
import {ThemeColor} from '../../../constants/colors';
import {saveLastAppModuleId} from '../../../services/last-app-storage';
import {useAppModules} from '../AppModuleContext';
import type {AppModuleDefinition} from '../AppModuleRegistry';

type Props = {
  navigation: any;
  currentApp: 'notes' | 'roadmaps' | 'finance';
};

export default function AppSwitcher({navigation, currentApp}: Props) {
  const [visible, setVisible] = useState(false);
  const modules = useAppModules();
  const menuTheme = {
    colors: {
      onSurface: ThemeColor.primary,
      onSurfaceVariant: ThemeColor.primary,
    },
  };

  const switchTo = (module: AppModuleDefinition) => {
    setVisible(false);
    saveLastAppModuleId(module.id);
    navigation.navigate(module.entryRoute);
  };

  return (
    <Menu
      visible={visible}
      onDismiss={() => setVisible(false)}
      contentStyle={styles.menu}
      theme={menuTheme}
      anchor={
        <TouchableOpacity
          onPress={() => setVisible(true)}
          style={styles.button}
          accessibilityRole="button"
          accessibilityLabel="Changer d’application"
          accessibilityHint="Choisir Notes, Roadmaps ou Finance">
          <Image
            source={require('../../../../icons/generated/app-switcher-9dots.png')}
            style={styles.icon}
            resizeMode="contain"
          />
        </TouchableOpacity>
      }>
      {modules.map(module => {
        const isCurrentApp = currentApp === module.id;

        return (
          <Menu.Item
            key={module.id}
            title={module.label}
            leadingIcon={module.icon}
            trailingIcon={isCurrentApp ? 'check' : undefined}
            titleStyle={[
              styles.menuItemTitle,
              isCurrentApp && styles.currentMenuItemTitle,
            ]}
            accessibilityLabel={`${module.label}${isCurrentApp ? ', application actuelle' : ''}`}
            theme={menuTheme}
            onPress={() => switchTo(module)}
          />
        );
      })}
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
  menuItemTitle: {
    color: ThemeColor.primary,
  },
  currentMenuItemTitle: {
    fontWeight: '700',
  },
});
