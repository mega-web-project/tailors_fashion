import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';
import '../global.css';

import { AppProvider } from '@/src/providers/app-provider';
import { LoadingScreen } from '@/src/components/ui/loading-screen';
import { firebaseReady } from '@/src/lib/firebase';

export default function RootLayout() {
  return (
    <AppProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(onboarding)" />
        <Stack.Screen name="(app)" />
        <Stack.Screen name="modal" options={{ presentation: 'modal' }} />
      </Stack>
      <StatusBar style="light" />
      {!firebaseReady ? <LoadingScreen message="Configure Firebase environment variables to begin." /> : null}
    </AppProvider>
  );
}
