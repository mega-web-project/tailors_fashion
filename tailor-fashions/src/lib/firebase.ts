import { initializeApp, getApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth, initializeAuth, getReactNativePersistence, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { getFunctions, type Functions } from 'firebase/functions';
import { getStorage, type FirebaseStorage } from 'firebase/storage';
import { getAnalytics, isSupported, type Analytics } from 'firebase/analytics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

import { env, firebaseConfigReady } from '@/src/config/env';

const firebaseConfig = {
  apiKey: env.firebaseApiKey,
  authDomain: env.firebaseAuthDomain,
  projectId: env.firebaseProjectId,
  storageBucket: env.firebaseStorageBucket,
  messagingSenderId: env.firebaseMessagingSenderId,
  appId: env.firebaseAppId,
  measurementId: env.firebaseMeasurementId,
};

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let firestoreInstance: Firestore | null = null;
let functionsInstance: Functions | null = null;
let storageInstance: FirebaseStorage | null = null;
let analyticsInstance: Analytics | null = null;

export const firebaseReady = firebaseConfigReady;

export function getFirebaseApp(): FirebaseApp | null {
  if (!firebaseConfigReady) {
    return null;
  }

  if (appInstance) {
    return appInstance;
  }

  appInstance = getApps().length ? getApp() : initializeApp(firebaseConfig);
  return appInstance;
}

export function getFirebaseAuth(): Auth | null {
  const app = getFirebaseApp();
  if (!app) {
    return null;
  }

  if (authInstance) {
    return authInstance;
  }

  if (Platform.OS === 'web') {
    authInstance = getAuth(app);
    return authInstance;
  }

  try {
    authInstance = initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  } catch {
    authInstance = getAuth(app);
  }

  return authInstance;
}

export function getFirebaseFirestore(): Firestore | null {
  const app = getFirebaseApp();
  if (!app) return null;
  if (!firestoreInstance) firestoreInstance = getFirestore(app);
  return firestoreInstance;
}

export function getFirebaseFunctions(): Functions | null {
  const app = getFirebaseApp();
  if (!app) return null;
  if (!functionsInstance) functionsInstance = getFunctions(app, env.firebaseFunctionsRegion);
  return functionsInstance;
}

export function getFirebaseStorage(): FirebaseStorage | null {
  const app = getFirebaseApp();
  if (!app) return null;
  if (!storageInstance) storageInstance = getStorage(app);
  return storageInstance;
}

export async function getFirebaseAnalytics(): Promise<Analytics | null> {
  if (!firebaseConfigReady) {
    return null;
  }

  if (analyticsInstance) {
    return analyticsInstance;
  }

  if (!(await isSupported())) {
    return null;
  }

  const app = getFirebaseApp();
  if (!app) return null;
  analyticsInstance = getAnalytics(app);
  return analyticsInstance;
}

export function requireFirebase() {
  const app = getFirebaseApp();
  if (!app) {
    throw new Error(
      'Firebase is not configured. Add the EXPO_PUBLIC_FIREBASE_* environment variables before running the app.',
    );
  }

  return {
    app,
    auth: getFirebaseAuth(),
    db: getFirebaseFirestore(),
    functions: getFirebaseFunctions(),
    storage: getFirebaseStorage(),
  };
}
