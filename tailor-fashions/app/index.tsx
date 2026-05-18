import { useEffect } from 'react';
import { useRouter } from 'expo-router';

import { LoadingScreen } from '@/src/components/ui/loading-screen';
import { getPostAuthRoute } from '@/src/lib/auth-routing';
import { useAuthStore } from '@/src/stores/auth-store';

export default function RootIndex() {
  const router = useRouter();
  const status = useAuthStore((state) => state.status);
  const profile = useAuthStore((state) => state.profile);

  useEffect(() => {
    if (status === 'loading') {
      return;
    }

    const nextPath = getPostAuthRoute(profile);
    if (nextPath) {
      router.replace(nextPath);
    }
  }, [profile, router, status]);

  if (status === 'loading') {
    return <LoadingScreen />;
  }

  return null;
}
