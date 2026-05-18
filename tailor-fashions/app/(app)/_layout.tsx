import { Stack, Tabs, useSegments } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { LoadingScreen } from '@/src/components/ui/loading-screen';
import CustomTabBar from '@/src/navigation/CustomTabBar';
import { useAuthStore } from '@/src/stores/auth-store';

export default function AppLayout() {
  const status = useAuthStore((state) => state.status);
  const role = useAuthStore((state) => state.role ?? state.profile?.role);
  const segments = useSegments();
  const isVendorRoute = segments.some(
    (segment) => typeof segment === 'string' && segment.startsWith('tailor-'),
  );

  if (status === 'loading') {
    return <LoadingScreen />;
  }

  if (role === 'vendor' || isVendorRoute) {
    return <Stack screenOptions={{ headerShown: false }} />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
      }}
      tabBar={(props) => <CustomTabBar {...props} />}>
      <Tabs.Screen
        name="home"
        options={{
          title: 'Home',
          tabBarLabel: 'Home',
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? 'home' : 'home-outline'} color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="search"
        options={{
          title: 'Search',
          tabBarLabel: 'Search',
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? 'search' : 'search-outline'} color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="orders"
        options={{
          title: 'Orders',
          tabBarLabel: 'Orders',
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? 'bag-handle' : 'bag-handle-outline'} color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarLabel: 'Profile',
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? 'person' : 'person-outline'} color={color} size={size} />
          ),
        }}
      />
    </Tabs>
  );
}
