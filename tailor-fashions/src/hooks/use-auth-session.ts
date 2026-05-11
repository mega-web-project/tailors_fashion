import { useMemo } from 'react';

import { useAuthStore } from '@/src/stores/auth-store';

export function useAuthSession() {
  const status = useAuthStore((state) => state.status);
  const profile = useAuthStore((state) => state.profile);
  const role = useAuthStore((state) => state.role);
  const onboardingCompleted = useAuthStore((state) => state.onboardingCompleted);

  return useMemo(
    () => ({
      status,
      profile,
      role,
      onboardingCompleted,
      isAuthenticated: status === 'authenticated',
      isGuest: status === 'unauthenticated',
    }),
    [onboardingCompleted, profile, role, status],
  );
}
