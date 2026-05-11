import { Platform } from 'react-native';
import { initializeAppCheck, ReCaptchaV3Provider, type AppCheck } from 'firebase/app-check';

import { env } from '@/src/config/env';
import { getFirebaseApp, firebaseReady } from '@/src/lib/firebase';

let appCheckInstance: AppCheck | null = null;

export function configureAppCheck(): AppCheck | null {
  if (!firebaseReady || Platform.OS !== 'web') {
    return null;
  }

  if (appCheckInstance) {
    return appCheckInstance;
  }

  const app = getFirebaseApp();
  if (!app || !env.appCheckWebKey) {
    return null;
  }

  appCheckInstance = initializeAppCheck(app, {
    provider: new ReCaptchaV3Provider(env.appCheckWebKey),
    isTokenAutoRefreshEnabled: true,
  });

  return appCheckInstance;
}
