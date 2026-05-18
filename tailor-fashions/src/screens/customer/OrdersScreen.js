import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OrderCard } from '@/src/components/customer/OrderCard';
import { Button } from '@/src/components/ui/button';
import { useCustomerStore } from '@/src/store/customerStore';
import { confirmCustomerOrderReceived } from '@/src/services/order.service';
import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';

const tabs = [
  { key: 'active', label: 'Active' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
];

export function OrdersScreen() {
  const router = useRouter();
  const orders = useCustomerStore((state) => state.orders);
  const isHydrated = useCustomerStore((state) => state.isHydrated);
  const updateOrderStatusLocal = useCustomerStore((state) => state.updateOrderStatusLocal);
  const [selectedTab, setSelectedTab] = useState('active');

  const confirmReceived = async (order) => {
    try {
      await confirmCustomerOrderReceived(order.id);
      updateOrderStatusLocal(order.id, 'completed', {
        progress: 100,
        step: 5,
        statusMessage: 'Order received and confirmed by customer',
      });
    } catch (error) {
      Alert.alert('Could not confirm delivery', error instanceof Error ? error.message : 'Please try again.');
    }
  };

  const filteredOrders = useMemo(() => {
    if (selectedTab === 'active') {
      return orders.filter((order) => ['pending', 'accepted', 'in_progress', 'shipped'].includes(order.status));
    }
    if (selectedTab === 'completed') {
      return orders.filter((order) => order.status === 'completed');
    }
    return orders.filter((order) => ['cancelled', 'disputed'].includes(order.status));
  }, [orders, selectedTab]);

  const activeCount = orders.filter((order) => ['pending', 'accepted', 'in_progress', 'shipped'].includes(order.status)).length;
  const completedCount = orders.filter((order) => order.status === 'completed').length;

  return (
    <SafeAreaView style={styles.scaffold}>
      <View style={styles.header}>
        <Text style={styles.title}>My orders</Text>
        <Text style={styles.subtitle}>{activeCount} active • {completedCount} completed</Text>
      </View>

      <View style={styles.tabRow}>
        {tabs.map((tab) => (
          <Pressable key={tab.key} onPress={() => setSelectedTab(tab.key)} style={[styles.tabPill, selectedTab === tab.key ? styles.tabPillActive : styles.tabPillInactive]}>
            <Text style={[styles.tabText, selectedTab === tab.key ? styles.tabTextActive : styles.tabTextInactive]}>
              {tab.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {!isHydrated ? (
        <View style={styles.emptyState}>
          <View style={styles.emptyCircle} />
          <Text style={styles.emptyTitle}>Loading orders</Text>
          <Text style={styles.emptySubtitle}>Fetching your order history from Firebase</Text>
        </View>
      ) : filteredOrders.length === 0 ? (
        <View style={styles.emptyState}>
          <View style={styles.emptyCircle} />
          <Text style={styles.emptyTitle}>No orders yet</Text>
          <Text style={styles.emptySubtitle}>Browse dresses and place your first order</Text>
          <View style={styles.emptyButton}>
            <Button label="Explore dresses" onPress={() => router.push('/home')} />
          </View>
        </View>
      ) : (
        <FlatList
          data={filteredOrders}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <View style={styles.orderWrap}>
              <OrderCard order={item} onPress={() => router.push(`/order-detail?orderId=${item.id}`)} />
              <View style={styles.actionRow}>
                {['pending', 'accepted', 'in_progress', 'shipped'].includes(item.status) ? (
                  <Button label="Message vendor" variant="secondary" style={styles.smallButton} onPress={() => router.push(`/messaging/${item.id}`)} />
                ) : null}
                {item.status === 'shipped' ? (
                  <Button label="Confirm received" style={styles.smallButton} onPress={() => confirmReceived(item)} />
                ) : null}
                {item.status === 'completed' ? (
                  <Button label="Leave a review" style={styles.smallButton} onPress={() => router.push('/reviews')} />
                ) : null}
              </View>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scaffold: {
    flex: 1,
    backgroundColor: Colors.cream,
  },
  header: {
    backgroundColor: Colors.heroDark,
    paddingTop: 16,
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  title: {
    color: Colors.white,
    fontFamily: Typography.display,
    fontSize: 22,
  },
  subtitle: {
    marginTop: 4,
    color: 'rgba(255,255,255,0.55)',
    fontFamily: Typography.body,
    fontSize: 12,
  },
  tabRow: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: 'row',
    gap: 8,
    backgroundColor: Colors.cream,
  },
  tabPill: {
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderWidth: 1,
  },
  tabPillActive: {
    backgroundColor: Colors.gold,
    borderColor: Colors.gold,
  },
  tabPillInactive: {
    backgroundColor: Colors.white,
    borderColor: Colors.goldBorder,
  },
  tabText: {
    fontSize: 12,
  },
  tabTextActive: {
    color: Colors.white,
    fontFamily: Typography.bodyMedium,
  },
  tabTextInactive: {
    color: Colors.muted,
    fontFamily: Typography.body,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  orderWrap: {
    marginBottom: 10,
  },
  actionRow: {
    marginTop: 8,
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  smallButton: {
    minHeight: 40,
    height: 'auto',
    paddingVertical: 8,
    paddingHorizontal: 14,
    flexGrow: 1,
    flexBasis: '48%',
    minWidth: 140,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  emptyCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.creamDark,
    marginBottom: 14,
  },
  emptyTitle: {
    color: Colors.ink,
    fontFamily: Typography.display,
    fontSize: 16,
  },
  emptySubtitle: {
    marginTop: 6,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 12,
  },
  emptyButton: {
    marginTop: 14,
  },
});

export default OrdersScreen;
