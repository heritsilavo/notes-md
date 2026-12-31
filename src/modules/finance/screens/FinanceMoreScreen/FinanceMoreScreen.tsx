import React from 'react';
import {Pressable, ScrollView, StyleSheet, View} from 'react-native';
import {NavigationProp, ParamListBase} from '@react-navigation/native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Icon, Text} from 'react-native-paper';
import FinanceScreenIntro from '../../components/FinanceScreenIntro/FinanceScreenIntro';
import AppSwitcher from '../../../../app/modules/AppSwitcher/AppSwitcher';
import {ThemeColor} from '../../../../constants/colors';
import {FINANCE_MORE_ITEMS} from '../../navigation/finance-navigation';

type Props = {navigation: NavigationProp<ParamListBase>};

export default function FinanceMoreScreen({navigation}: Props) {
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View>
            <Text variant="headlineSmall" style={styles.title}>Plus</Text>
            <Text variant="bodyMedium" style={styles.subtitle}>Autres fonctionnalités Finance</Text>
          </View>
          <AppSwitcher navigation={navigation} currentApp="finance" />
        </View>
        <FinanceScreenIntro text="Tous les autres outils de Finance sont ici : comptes, activités, analyses, charges récurrentes et paramètres." />
        <View style={styles.list}>
          {FINANCE_MORE_ITEMS.map((item, index) => (
            <Pressable
              key={item.route}
              accessibilityRole="button"
              onPress={() => navigation.navigate(item.route)}
              style={[styles.item, index > 0 && styles.divider]}>
              <View style={styles.itemIcon}><Icon source={item.icon} size={23} color={ThemeColor.primary} /></View>
              <Text variant="titleMedium" style={styles.itemLabel}>{item.label}</Text>
              <Icon source="chevron-right" size={22} color="#687887" />
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {flex: 1, backgroundColor: '#F5F7FA'},
  content: {padding: 16, paddingBottom: 24, gap: 20},
  header: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12},
  title: {color: ThemeColor.primary, fontWeight: '700'},
  subtitle: {color: '#566676'},
  list: {backgroundColor: '#FFFFFF', borderRadius: 16, overflow: 'hidden'},
  item: {minHeight: 64, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12},
  divider: {borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#DCE3EA'},
  itemIcon: {width: 38, height: 38, borderRadius: 12, backgroundColor: '#E5EDF6', alignItems: 'center', justifyContent: 'center'},
  itemLabel: {flex: 1, color: ThemeColor.primary},
});
