import { useEffect, useRef } from 'react';
import { Stack, usePathname, useRouter } from 'expo-router';

import { useAuthStore } from '@/src/stores/auth-store';

export default function OnboardingLayout() {
  const router = useRouter();
  const pathname = usePathname();
  const status = useAuthStore((state) => state.status);
  const profile = useAuthStore((state) => state.profile);
  const lastRedirect = useRef<string | null>(null);

  useEffect(() => {
    if (status === 'loading' || !profile?.profileComplete) {
      return;
    }

    const nextPath = '/home';
    if (pathname === nextPath || lastRedirect.current === nextPath) {
      return;
    }

    lastRedirect.current = nextPath;
    router.replace(nextPath);
  }, [pathname, profile?.profileComplete, router, status]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="customer" />
      <Stack.Screen name="vendor" />
    </Stack>
  );
}
