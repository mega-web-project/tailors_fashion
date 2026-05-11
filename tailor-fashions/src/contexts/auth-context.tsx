import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { doc, getDoc, getDocFromCache } from 'firebase/firestore';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { getFirebaseAuth, getFirebaseFirestore, firebaseReady } from '@/src/lib/firebase';
import { storageGetItem, storageRemoveItem, storageSetItem } from '@/src/lib/storage';
import { useAuthStore } from '@/src/stores/auth-store';
import { clearLoginCredentials } from '@/src/services/auth.service';
import type { AppUserProfile, AuthProviderId } from '@/src/types/domain';

type AuthContextValue = {
  ready: boolean;
  signOutUser: () => Promise<void>;
  refreshUserProfile: () => Promise<void>;
  bootstrapProfile: (firebaseUser: User, provider: AuthProviderId) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const defaultProfile = (user: User, provider: AuthProviderId): AppUserProfile => ({
  uid: user.uid,
  fullName: user.displayName ?? 'Fashion member',
  username: (user.email?.split('@')[0] ?? user.phoneNumber ?? `user_${user.uid.slice(0, 6)}`).replace(
    /[^a-zA-Z0-9_]/g,
    '',
  ),
  email: user.email,
  phoneNumber: user.phoneNumber,
  role: 'customer',
  country: 'Nigeria',
  onboardingStatus: 'new',
  profileComplete: false,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  rememberMe: true,
  biometricEnabled: false,
});

async function cacheProfile(profile: AppUserProfile) {
  await storageSetItem(`profile_${profile.uid}`, JSON.stringify(profile));
}

async function readCachedProfile(uid: string) {
  const snap = await storageGetItem(`profile_${uid}`);
  return snap ? (JSON.parse(snap) as AppUserProfile) : null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const auth = getFirebaseAuth();
  const db = getFirebaseFirestore();

  useEffect(() => {
    let isMounted = true;

    async function bootstrapAuth() {
      if (!firebaseReady || !auth || !db) {
        if (!isMounted) return;
        setReady(true);
        useAuthStore.getState().setLoading();
        useAuthStore
          .getState()
          .setError('Firebase is not configured. Add the EXPO_PUBLIC_FIREBASE_* environment variables to enable auth.');
        return;
      }

      try {
        await auth.authStateReady();
      } catch {
        // If auth state readiness fails, fall through to the listener and cache fallback.
      }

      if (!isMounted) return;

      const currentUser = auth.currentUser;
      if (currentUser) {
        const ref = doc(db, 'users', currentUser.uid);
        const provider = (currentUser.providerData[0]?.providerId as AuthProviderId) ?? 'password';

        try {
          const snapshot = await getDoc(ref);

          if (!isMounted) return;

          if (!snapshot.exists()) {
            const profile = defaultProfile(currentUser, provider);
            await cacheProfile(profile);
            useAuthStore.getState().setSession({
              firebaseUid: currentUser.uid,
              provider,
              role: profile.role,
              profile,
              onboardingCompleted: false,
            });
            setReady(true);
          } else {
            const data = snapshot.data() as AppUserProfile;
            await cacheProfile(data);
            useAuthStore.getState().setSession({
              firebaseUid: currentUser.uid,
              provider,
              role: data.role,
              profile: data,
              onboardingCompleted: data.profileComplete,
            });
            setReady(true);
          }
        } catch {
          try {
            const cachedProfile = await readCachedProfile(currentUser.uid);
            if (!isMounted) return;

            if (cachedProfile) {
              useAuthStore.getState().setSession({
                firebaseUid: currentUser.uid,
                provider,
                role: cachedProfile.role,
                profile: cachedProfile,
                onboardingCompleted: cachedProfile.profileComplete,
              });
              useAuthStore.getState().setError('Working offline. Showing your last saved profile.');
              setReady(true);
              return;
            }

            const offlineSnapshot = await getDocFromCache(ref);
            if (!isMounted) return;

            if (offlineSnapshot.exists()) {
              const cachedProfile = offlineSnapshot.data() as AppUserProfile;
              await cacheProfile(cachedProfile);
              useAuthStore.getState().setSession({
                firebaseUid: currentUser.uid,
                provider,
                role: cachedProfile.role,
                profile: cachedProfile,
                onboardingCompleted: cachedProfile.profileComplete,
              });
              useAuthStore.getState().setError('Working offline. Showing your last saved profile.');
              setReady(true);
              return;
            }
          } catch {
            // Fall through to a local default profile so the app can continue booting.
          }

          const profile = defaultProfile(currentUser, provider);
          await cacheProfile(profile);
          if (!isMounted) return;

          useAuthStore.getState().setSession({
            firebaseUid: currentUser.uid,
            provider,
            role: profile.role,
            profile,
            onboardingCompleted: false,
          });
          useAuthStore.getState().setError('Working offline. Using a local profile until Firestore reconnects.');
          setReady(true);
        }
      } else {
        useAuthStore.getState().clearSession();
        setReady(true);
      }
    }

    void bootstrapAuth();

    if (!firebaseReady || !auth || !db) {
      setReady(true);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (!isMounted) return;

      if (!firebaseUser) {
        useAuthStore.getState().clearSession();
        setReady(true);
        return;
      }

      void (async () => {
        const ref = doc(db, 'users', firebaseUser.uid);
        const provider = (firebaseUser.providerData[0]?.providerId as AuthProviderId) ?? 'password';

        try {
          const snapshot = await getDoc(ref);

          if (!isMounted) return;

          if (!snapshot.exists()) {
            const profile = defaultProfile(firebaseUser, provider);
            await cacheProfile(profile);
            useAuthStore.getState().setSession({
              firebaseUid: firebaseUser.uid,
              provider,
              role: profile.role,
              profile,
              onboardingCompleted: false,
            });
            setReady(true);
            return;
          }

          const data = snapshot.data() as AppUserProfile;
          await cacheProfile(data);
          useAuthStore.getState().setSession({
            firebaseUid: firebaseUser.uid,
            provider,
            role: data.role,
            profile: data,
            onboardingCompleted: data.profileComplete,
          });
        } catch {
          try {
            const cachedProfile = await readCachedProfile(firebaseUser.uid);
            if (!isMounted) return;

            if (cachedProfile) {
              useAuthStore.getState().setSession({
                firebaseUid: firebaseUser.uid,
                provider,
                role: cachedProfile.role,
                profile: cachedProfile,
                onboardingCompleted: cachedProfile.profileComplete,
              });
              useAuthStore.getState().setError('Working offline. Showing your last saved profile.');
              setReady(true);
              return;
            }

            const offlineSnapshot = await getDocFromCache(ref);
            if (!isMounted) return;

            if (offlineSnapshot.exists()) {
              const cachedProfile = offlineSnapshot.data() as AppUserProfile;
              await cacheProfile(cachedProfile);
              useAuthStore.getState().setSession({
                firebaseUid: firebaseUser.uid,
                provider,
                role: cachedProfile.role,
                profile: cachedProfile,
                onboardingCompleted: cachedProfile.profileComplete,
              });
              useAuthStore.getState().setError('Working offline. Showing your last saved profile.');
              setReady(true);
              return;
            }
          } catch {
            // Fall through to a local default profile so the app can continue booting.
          }

          const profile = defaultProfile(firebaseUser, provider);
          await cacheProfile(profile);
          if (!isMounted) return;

          useAuthStore.getState().setSession({
            firebaseUid: firebaseUser.uid,
            provider,
            role: profile.role,
            profile,
            onboardingCompleted: false,
          });
          useAuthStore.getState().setError('Working offline. Using a local profile until Firestore reconnects.');
        } finally {
          setReady(true);
        }
      })();
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [auth, db]);

  const value = useMemo<AuthContextValue>(
    () => ({
      ready,
      signOutUser: async () => {
        if (auth) {
          await signOut(auth);
        }
        await clearLoginCredentials();
        await Promise.all([
          storageRemoveItem('rememberMe'),
          storageRemoveItem('biometricEnabled'),
          storageRemoveItem('authProvider'),
        ]);
        useAuthStore.getState().clearSession();
      },
      refreshUserProfile: async () => {
        const currentUser = auth?.currentUser;
        if (!currentUser) return;
        const snap = await storageGetItem(`profile_${currentUser.uid}`);
        if (snap) {
          useAuthStore.getState().patchProfile(JSON.parse(snap) as Partial<AppUserProfile>);
        }
      },
      bootstrapProfile: async (firebaseUser: User, provider: AuthProviderId) => {
        const profile = defaultProfile(firebaseUser, provider);
        useAuthStore.getState().setSession({
          firebaseUid: firebaseUser.uid,
          provider,
          role: profile.role,
          profile,
          onboardingCompleted: false,
        });
      },
    }),
    [auth, ready],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuthContext must be used within AuthProvider');
  }
  return context;
}
