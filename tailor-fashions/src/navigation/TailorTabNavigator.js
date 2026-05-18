import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';
import DashboardScreenView from '@/src/screens/tailor/DashboardScreen';
import ListingsScreenView from '@/src/screens/tailor/ListingsScreen';
import AddListingScreenView from '@/src/screens/tailor/AddListingScreen';
import TailorOrdersScreenView from '@/src/screens/tailor/TailorOrdersScreen';
import OrderDetailScreenView from '@/src/screens/tailor/OrderDetailScreen';
import WalletScreenView from '@/src/screens/tailor/WalletScreen';
import ShopProfileScreenView from '@/src/screens/tailor/ShopProfileScreen';
import MessagingScreenView from '@/src/screens/tailor/MessagingScreen';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

function tabIcon(routeName, focused, color) {
  const map = {
    Dashboard: focused ? 'speedometer' : 'speedometer-outline',
    Listings: focused ? 'grid' : 'grid-outline',
    Orders: focused ? 'clipboard' : 'clipboard-outline',
    Wallet: focused ? 'wallet' : 'wallet-outline',
    Shop: focused ? 'storefront' : 'storefront-outline',
  };
  return <Ionicons name={map[routeName] || 'ellipse-outline'} size={22} color={color} />;
}

function VendorTabs() {
  const insets = useSafeAreaInsets();
  const bottomInset = insets.bottom || 12;

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: Colors.gold,
        tabBarInactiveTintColor: Colors.muted,
        tabBarStyle: {
          backgroundColor: Colors.white,
          borderTopWidth: 0.5,
          borderTopColor: Colors.goldBorder,
          height: 64 + bottomInset,
          paddingBottom: bottomInset,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontFamily: Typography.bodyMedium,
          fontSize: 11,
        },
        tabBarIcon: ({ focused, color }) => tabIcon(route.name, focused, color),
      })}>
      <Tab.Screen name="Dashboard" component={DashboardScreenView} options={{ title: 'Home' }} />
      <Tab.Screen name="Listings" component={ListingsScreenView} options={{ title: 'Listings' }} />
      <Tab.Screen name="Orders" component={TailorOrdersScreenView} options={{ title: 'Orders' }} />
      <Tab.Screen name="Wallet" component={WalletScreenView} options={{ title: 'Wallet' }} />
      <Tab.Screen name="Shop" component={ShopProfileScreenView} options={{ title: 'Profile' }} />
    </Tab.Navigator>
  );
}

export default function VendorTabNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="VendorTabs" component={VendorTabs} />
      <Stack.Screen name="AddListing" component={AddListingScreenView} />
      <Stack.Screen name="OrderDetail" component={OrderDetailScreenView} />
      <Stack.Screen name="Messaging" component={MessagingScreenView} />
    </Stack.Navigator>
  );
}
