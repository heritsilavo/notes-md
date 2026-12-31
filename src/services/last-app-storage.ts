import AsyncStorage from '@react-native-async-storage/async-storage';

const LAST_APP_MODULE_KEY = 'app_lastModuleId';

export async function getLastAppModuleId(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(LAST_APP_MODULE_KEY);
  } catch {
    return null;
  }
}

export async function saveLastAppModuleId(moduleId: string): Promise<void> {
  try {
    await AsyncStorage.setItem(LAST_APP_MODULE_KEY, moduleId);
  } catch {
    // Le choix de l'application n'est qu'une préférence : l'échec ne bloque pas la navigation.
  }
}
