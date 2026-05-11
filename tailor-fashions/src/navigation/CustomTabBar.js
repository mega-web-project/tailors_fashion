import { memo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';

function getIconName(routeName, focused) {
  switch (routeName) {
    case 'home':
    case 'Home':
      return focused ? 'home' : 'home-outline';
    case 'search':
    case 'Search':
      return focused ? 'search' : 'search-outline';
    case 'orders':
    case 'Orders':
      return focused ? 'bag-handle' : 'bag-handle-outline';
    case 'profile':
    case 'Profile':
      return focused ? 'person' : 'person-outline';
    default:
      return focused ? 'ellipse' : 'ellipse-outline';
  }
}

const CustomTabBar = memo(function CustomTabBar({ state, descriptors, navigation }) {
  const insets = useSafeAreaInsets();
  const routes = Array.isArray(state?.routes) ? state.routes : [];
  const visibleRoutes = routes.filter((route) =>
    ['home', 'search', 'orders', 'profile', 'Home', 'Search', 'Orders', 'Profile'].includes(route.name),
  );

  return (
    <View
      style={[
        styles.container,
        {
          paddingBottom: insets.bottom || 12,
          height: 64 + (insets.bottom || 0),
        },
      ]}>
      {visibleRoutes.map((route) => {
        const { options = {} } = descriptors?.[route.key] ?? {};
        const index = routes.findIndex((item) => item.key === route.key);
        const isActive = state?.index === index;
        const label = options.tabBarLabel ?? options.title ?? route.name;
        const iconName = getIconName(route.name, isActive);
        const tabIcon = typeof options.tabBarIcon === 'function' ? options.tabBarIcon : null;

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });

          if (!isActive && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        const onLongPress = () => {
          navigation.emit({
            type: 'tabLongPress',
            target: route.key,
          });
        };

        return (
          <TouchableOpacity
            key={route.key}
            activeOpacity={0.55}
            accessibilityRole="button"
            accessibilityState={isActive ? { selected: true } : {}}
            accessibilityLabel={options.tabBarAccessibilityLabel ?? String(label)}
            onPress={onPress}
            onLongPress={onLongPress}
            style={styles.tabItem}>
            <View style={styles.tabItemInner}>
              <View style={styles.iconWrap}>
                {tabIcon ? (
                  tabIcon({
                    focused: isActive,
                    color: isActive ? Colors.gold : Colors.muted,
                    size: 24,
                  })
                ) : (
                  <Ionicons name={iconName} size={24} color={isActive ? Colors.gold : Colors.muted} />
                )}
              </View>
              <Text
                numberOfLines={1}
                style={[
                  styles.label,
                  {
                    color: isActive ? Colors.gold : Colors.muted,
                    fontFamily: isActive ? Typography.bodyMedium : Typography.body,
                  },
                ]}>
                {label}
              </Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: Colors.white,
    borderTopWidth: 0.5,
    borderTopColor: Colors.goldBorder,
    paddingTop: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 0,
  },
  tabItemInner: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    minHeight: 44,
    width: '100%',
  },
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 11,
    letterSpacing: 0.1,
    marginTop: 0,
    textAlign: 'center',
  },
});

export default CustomTabBar;
