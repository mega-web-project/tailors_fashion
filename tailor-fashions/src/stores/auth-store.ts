import { create } from 'zustand';

import type { AppUserProfile, AuthProviderId, UserRole } from '@/src/types/domain';

type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

interface AuthState {
  status: AuthStatus;
  firebaseUid: string | null;
  provider: AuthProviderId | null;
  role: UserRole | null;
  profile: AppUserProfile | null;
  rememberMe: boolean;
  biometricEnabled: boolean;
  onboardingCompleted: boolean;
  error: string | null;
  setLoading: () => void;
  setSession: (payload: {
    firebaseUid: string;
    provider: AuthProviderId;
    role: UserRole | null;
    profile: AppUserProfile | null;
    onboardingCompleted?: boolean;
  }) => void;
  setError: (message: string | null) => void;
  setRememberMe: (value: boolean) => void;
  setBiometricEnabled: (value: boolean) => void;
  clearSession: () => void;
  patchProfile: (profile: Partial<AppUserProfile>) => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  status: 'loading',
  firebaseUid: null,
  provider: null,
  role: null,
  profile: null,
  rememberMe: true,
  biometricEnabled: false,
  onboardingCompleted: false,
  error: null,
  setLoading: () => set({ status: 'loading', error: null }),
  setSession: ({ firebaseUid, provider, role, profile, onboardingCompleted = false }) => {
    const current = get();
    const currentProfileJson = JSON.stringify(current.profile);
    const nextProfileJson = JSON.stringify(profile);
    const isSameSession =
      current.status === 'authenticated' &&
      current.firebaseUid === firebaseUid &&
      current.provider === provider &&
      current.role === role &&
      current.onboardingCompleted === onboardingCompleted &&
      currentProfileJson === nextProfileJson;

    if (isSameSession) {
      return;
    }

    set({
      status: 'authenticated',
      firebaseUid,
      provider,
      role,
      profile,
      onboardingCompleted,
      error: null,
    });
  },
  setError: (message) => set({ error: message }),
  setRememberMe: (value) => set({ rememberMe: value }),
  setBiometricEnabled: (value) => set({ biometricEnabled: value }),
  clearSession: () => {
    const current = get();

    if (
      current.status === 'unauthenticated' &&
      current.firebaseUid === null &&
      current.provider === null &&
      current.role === null &&
      current.profile === null &&
      current.onboardingCompleted === false &&
      current.error === null
    ) {
      return;
    }

    set({
      status: 'unauthenticated',
      firebaseUid: null,
      provider: null,
      role: null,
      profile: null,
      onboardingCompleted: false,
      error: null,
    });
  },
  patchProfile: (profile) => {
    const current = get().profile;
    if (!current) {
      return;
    }

    const nextProfile = {
      ...current,
      ...profile,
      uid: current.uid,
      role: profile.role ?? current.role,
      onboardingStatus: profile.onboardingStatus ?? current.onboardingStatus,
      profileComplete: profile.profileComplete ?? current.profileComplete,
    };

    if (JSON.stringify(current) === JSON.stringify(nextProfile)) {
      return;
    }

    set({ profile: nextProfile });
  },
}));
