import { useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'expo-router';

import { LoadingScreen } from '@/src/components/ui/loading-screen';
import { getPostAuthRoute } from '@/src/lib/auth-routing';
import { useAuthStore } from '@/src/stores/auth-store';

export default function RootIndex() {
  const router = useRouter();
  const pathname = usePathname();
  const status = useAuthStore((state) => state.status);
  const profile = useAuthStore((state) => state.profile);
  const lastRedirect = useRef<string | null>(null);

  useEffect(() => {
    if (status === 'loading' || pathname !== '/') {
      return;
    }

    const nextPath = getPostAuthRoute(profile);

    if (!nextPath || lastRedirect.current === nextPath) {
      return;
    }

    lastRedirect.current = nextPath;
    router.replace(nextPath);
  }, [pathname, profile, router, status]);

  if (status === 'loading') {
    return <LoadingScreen />;
  }

  return null;
}
