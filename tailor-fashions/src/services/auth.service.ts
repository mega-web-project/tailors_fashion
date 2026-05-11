import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { httpsCallable } from 'firebase/functions';
import {
  GoogleAuthProvider,
  type Auth,
  signInWithCredential,
  signInWithCustomToken,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  sendPasswordResetEmail,
  signOut,
  type UserCredential,
} from 'firebase/auth';

import { getFirebaseAuth, getFirebaseFunctions, firebaseReady } from '@/src/lib/firebase';
import { upsertUserProfile } from '@/src/services/firestore.service';
import type { AppUserProfile, AuthProviderId, UserRole, VendorRole } from '@/src/types/domain';

const AUTH_PROVIDER_KEY = 'authProvider';
const AUTH_REMEMBER_ME_KEY = 'rememberMe';
const AUTH_EMAIL_KEY = 'authEmail';
const AUTH_PASSWORD_KEY = 'authPassword';

type SignupPayload = {
  fullName: string;
  username: string;
  email: string;
  phoneNumber: string;
  password: string;
  country: string;
  gender: string;
  role: UserRole;
  vendorRole?: VendorRole;
};

function requireAuth() {
  const auth = getFirebaseAuth();
  if (!auth || !firebaseReady) {
    throw new Error('Firebase Auth is not configured.');
  }
  return auth;
}

async function waitForAuthState(auth: Auth) {
  await auth.authStateReady();
}

function buildProfile(credential: UserCredential, payload: Partial<SignupPayload> = {}): AppUserProfile {
  const user = credential.user;
  const profile: AppUserProfile = {
    uid: user.uid,
    fullName: payload.fullName ?? user.displayName ?? 'Fashion member',
    username:
      payload.username ??
      (user.email?.split('@')[0] ?? user.phoneNumber ?? `user_${user.uid.slice(0, 6)}`).replace(
        /[^a-zA-Z0-9_]/g,
        '',
      ),
    email: payload.email ?? user.email,
    phoneNumber: payload.phoneNumber ?? user.phoneNumber,
    role: payload.role ?? 'customer',
    vendorRole: payload.vendorRole,
    country: payload.country ?? 'Nigeria',
    gender: payload.gender,
    onboardingStatus: 'new',
    profileComplete: false,
    photoURL: user.photoURL ?? null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    rememberMe: true,
    biometricEnabled: false,
  };

  if (payload.vendorRole) {
    profile.vendorRole = payload.vendorRole;
  }

  return profile;
}

export async function signInWithEmail(email: string, password: string) {
  const auth = requireAuth();
  const credential = await signInWithEmailAndPassword(auth, email, password);
  await waitForAuthState(auth);
  return credential;
}

export async function registerWithEmail(payload: SignupPayload) {
  const auth = requireAuth();
  const credential = await createUserWithEmailAndPassword(auth, payload.email, payload.password);
  await updateProfile(credential.user, {
    displayName: payload.fullName,
  });

  const profile = buildProfile(credential, payload);
  await upsertUserProfile(profile);
  await waitForAuthState(auth);
  return credential;
}

export async function resetPassword(email: string) {
  const auth = requireAuth();
  return sendPasswordResetEmail(auth, email);
}

export async function signOutUser() {
  const auth = requireAuth();
  await signOut(auth);
  await clearLoginCredentials();
  await SecureStore.deleteItemAsync(AUTH_PROVIDER_KEY);
  await SecureStore.deleteItemAsync(AUTH_REMEMBER_ME_KEY);
}

export async function authenticateWithGoogle(idToken: string, accessToken?: string | null) {
  const auth = requireAuth();
  const credential = GoogleAuthProvider.credential(idToken, accessToken ?? undefined);
  const result = await signInWithCredential(auth, credential);
  await waitForAuthState(auth);
  return result;
}

export async function isBiometricAvailable() {
  const hasHardware = await LocalAuthentication.hasHardwareAsync();
  const enrolled = await LocalAuthentication.isEnrolledAsync();
  return hasHardware && enrolled;
}

export async function authenticateBiometrically() {
  return LocalAuthentication.authenticateAsync({
    promptMessage: 'Sign in to StitchMarket',
    cancelLabel: 'Use password instead',
    fallbackLabel: 'Use password',
    disableDeviceFallback: false,
  });
}

export async function persistAuthPreference(provider: AuthProviderId, rememberMe: boolean) {
  await SecureStore.setItemAsync(AUTH_PROVIDER_KEY, provider);
  await SecureStore.setItemAsync(AUTH_REMEMBER_ME_KEY, rememberMe ? 'true' : 'false');
}

export async function readAuthPreference() {
  const provider = (await SecureStore.getItemAsync(AUTH_PROVIDER_KEY)) as AuthProviderId | null;
  const rememberMe = (await SecureStore.getItemAsync(AUTH_REMEMBER_ME_KEY)) === 'true';
  return { provider, rememberMe };
}

export async function persistLoginCredentials(email: string, password: string, rememberMe: boolean) {
  if (!rememberMe) {
    await clearLoginCredentials();
    return;
  }

  await SecureStore.setItemAsync(AUTH_EMAIL_KEY, email);
  await SecureStore.setItemAsync(AUTH_PASSWORD_KEY, password);
}

export async function readLoginCredentials() {
  const email = await SecureStore.getItemAsync(AUTH_EMAIL_KEY);
  const password = await SecureStore.getItemAsync(AUTH_PASSWORD_KEY);

  if (!email || !password) {
    return null;
  }

  return { email, password };
}

export async function clearLoginCredentials() {
  await Promise.all([
    SecureStore.deleteItemAsync(AUTH_EMAIL_KEY),
    SecureStore.deleteItemAsync(AUTH_PASSWORD_KEY),
  ]);
}

export async function exchangeCustomPhoneToken(verificationId: string, code: string) {
  const auth = requireAuth();
  const functions = getFirebaseFunctions();
  if (!functions) {
    throw new Error('Firebase Functions is not configured.');
  }

  const callable = httpsCallable(functions, 'auth-confirmPhoneOtp');
  const result = (await callable({ verificationId, code })) as { data: { customToken: string } };
  const credential = await signInWithCustomToken(auth, result.data.customToken);
  await waitForAuthState(auth);
  return credential;
}

export async function requestPhoneOtp(phoneNumber: string) {
  const functions = getFirebaseFunctions();
  if (!functions) {
    throw new Error('Firebase Functions is not configured.');
  }

  const callable = httpsCallable(functions, 'auth-sendPhoneOtp');
  const result = (await callable({ phoneNumber })) as {
    data: { verificationId: string; expiresAt: string };
  };
  return result.data;
}
