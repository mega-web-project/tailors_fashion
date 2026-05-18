import { Stack, useRouter } from 'expo-router';
import { useEffect } from 'react';

import { getPostAuthRoute } from '@/src/lib/auth-routing';
import { useAuthStore } from '@/src/stores/auth-store';

export default function OnboardingLayout() {
  const router = useRouter();
  const status = useAuthStore((state) => state.status);
  const profile = useAuthStore((state) => state.profile);

  useEffect(() => {
    if (status !== 'loading' && profile?.profileComplete) {
      router.replace(getPostAuthRoute(profile));
    }
  }, [profile, router, status]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="customer" />
      <Stack.Screen name="vendor" />
    </Stack>
  );
}
