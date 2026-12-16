import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Keychain from 'react-native-keychain';

const SERVICE_PREFIX = 'notemd.supabase.';

function serviceForKey(key: string): string {
  return `${SERVICE_PREFIX}${key}`;
}

/** Supabase storage backed by the device keychain, with one-time legacy migration. */
export const SecureAuthStorage = {
  async getItem(key: string): Promise<string | null> {
    const service = serviceForKey(key);
    const secureValue = await Keychain.getGenericPassword({ service });
    if (secureValue && secureValue.password) return secureValue.password;

    const legacyValue = await AsyncStorage.getItem(key);
    if (legacyValue !== null) {
      await Keychain.setGenericPassword('supabase', legacyValue, { service });
      await AsyncStorage.removeItem(key);
    }
    return legacyValue;
  },

  async setItem(key: string, value: string): Promise<void> {
    await Keychain.setGenericPassword('supabase', value, { service: serviceForKey(key) });
    await AsyncStorage.removeItem(key);
  },

  async removeItem(key: string): Promise<void> {
    await Keychain.resetGenericPassword({ service: serviceForKey(key) });
    await AsyncStorage.removeItem(key);
  },
};
