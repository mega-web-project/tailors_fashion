import { Redirect } from 'expo-router';

import { LoadingScreen } from '@/src/components/ui/loading-screen';
import { getPostAuthRoute } from '@/src/lib/auth-routing';
import { useAuthStore } from '@/src/stores/auth-store';

export default function RootIndex() {
  const status = useAuthStore((state) => state.status);
  const profile = useAuthStore((state) => state.profile);

  if (status === 'loading') {
    return <LoadingScreen />;
  }

  const nextPath = getPostAuthRoute(profile);

  if (nextPath) {
    return <Redirect href={nextPath} />;
  }

  return null;
}
