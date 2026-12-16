import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Keychain from 'react-native-keychain';

const ENABLED_KEY = 'notemd.biometric.enabled';
const BIOMETRIC_SERVICE = 'notemd.biometric.unlock';

export const BiometricService = {
  async getSupportedType(): Promise<Keychain.BIOMETRY_TYPE | null> {
    return Keychain.getSupportedBiometryType();
  },

  async isEnabled(): Promise<boolean> {
    return (await AsyncStorage.getItem(ENABLED_KEY)) === 'true';
  },

  async enable(): Promise<Keychain.BIOMETRY_TYPE> {
    const type = await this.getSupportedType();
    if (!type) throw new Error('Aucune authentification biométrique n’est disponible sur cet appareil.');

    await Keychain.setGenericPassword('notemd', 'unlock-enabled', {
      service: BIOMETRIC_SERVICE,
      accessControl: Keychain.ACCESS_CONTROL.BIOMETRY_ANY,
      accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
    await AsyncStorage.setItem(ENABLED_KEY, 'true');
    return type;
  },

  async authenticate(): Promise<void> {
    const credentials = await Keychain.getGenericPassword({
      service: BIOMETRIC_SERVICE,
      accessControl: Keychain.ACCESS_CONTROL.BIOMETRY_ANY,
      authenticationPrompt: {
        title: 'Déverrouiller NoteMD',
        subtitle: 'Confirme ton identité pour continuer',
        cancel: 'Annuler',
      },
    });
    if (!credentials) throw new Error('Authentification biométrique annulée.');
  },

  async disable(): Promise<void> {
    await Keychain.resetGenericPassword({ service: BIOMETRIC_SERVICE });
    await AsyncStorage.removeItem(ENABLED_KEY);
  },
};
