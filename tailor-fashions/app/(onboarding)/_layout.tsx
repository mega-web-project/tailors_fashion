import { Redirect, Stack } from 'expo-router';

import { useAuthStore } from '@/src/stores/auth-store';

export default function OnboardingLayout() {
  const status = useAuthStore((state) => state.status);
  const profile = useAuthStore((state) => state.profile);

  if (status !== 'loading' && profile?.profileComplete) {
    return <Redirect href="/home" />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="customer" />
      <Stack.Screen name="vendor" />
    </Stack>
  );
}
