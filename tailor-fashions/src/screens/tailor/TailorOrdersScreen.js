import { useCallback, useMemo, useState } from 'react';
import { Alert, FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';
import { useAuthStore } from '@/src/stores/auth-store';
import { useVendorStore } from '@/src/store/tailorStore';
import { TailorOrderCard } from '@/src/components/tailor/TailorOrderCard';
import { getVendorProfile, subscribeVendorOrders, updateOrderStatus } from '@/src/services/tailor.service';

const tabs = ['All', 'Pending', 'In progress', 'Shipped', 'Completed'];

function filterOrders(orders, tab) {
  if (tab === 'All') return orders;
  if (tab === 'Pending') return orders.filter((order) => order.status === 'pending');
  if (tab === 'In progress') return orders.filter((order) => order.status === 'accepted' || order.status === 'in_progress');
  if (tab === 'Shipped') return orders.filter((order) => order.status === 'shipped');
  if (tab === 'Completed') return orders.filter((order) => order.status === 'completed');
  return orders;
}

function emptySubtitle(tab) {
  const map = {
    All: 'Nothing has come in yet.',
    Pending: 'Pending orders will appear here.',
    'In progress': 'Orders you are actively making will show up here.',
    Shipped: 'Shipped orders waiting for delivery confirmation.',
    Completed: 'Completed orders will move here automatically.',
  };
  return map[tab] || 'No orders here yet.';
}

export function TailorOrdersScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const authUid = useAuthStore((state) => state.firebaseUid ?? state.profile?.uid);
  const activeTab = useVendorStore((state) => state.activeOrdersTab);
  const setActiveTab = useVendorStore((state) => state.setActiveOrdersTab);
  const orders = useVendorStore((state) => state.orders);
  const setOrders = useVendorStore((state) => state.setOrders);
  const updateOrderLocal = useVendorStore((state) => state.updateOrderStatusLocal);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [trackingNumber, setTrackingNumber] = useState('');
  const [courierName, setCourierName] = useState('');
  const [declineReason, setDeclineReason] = useState('');
  const [sheetMode, setSheetMode] = useState(null);
  const [error, setError] = useState('');
  const [busyOrderId, setBusyOrderId] = useState('');

  useFocusEffect(
    useCallback(() => {
      let unsubscribe = null;
      let mounted = true;

      const load = async () => {
        if (!authUid) {
          setLoading(false);
          return;
        }

        try {
          setLoading(true);
          setError('');
          await getVendorProfile(authUid);
          unsubscribe = subscribeVendorOrders(authUid, (items) => {
            setOrders(items);
            if (mounted) {
              setLoading(false);
            }
          });
        } catch (err) {
          console.error('[TailorOrdersScreen] Failed to load orders', {
            authUid,
            error: err,
          });
          if (mounted) {
            setError(err instanceof Error ? err.message : 'Could not load orders.');
            setLoading(false);
          }
        }
      };

      void load();

      return () => {
        mounted = false;
        if (unsubscribe) unsubscribe();
      };
    }, [authUid, setOrders]),
  );

  const counts = useMemo(
    () => ({
      pending: orders.filter((order) => order.status === 'pending').length,
      inProgress: orders.filter((order) => order.status === 'accepted' || order.status === 'in_progress').length,
    }),
    [orders],
  );

  const filteredOrders = useMemo(() => filterOrders(orders, activeTab), [activeTab, orders]);

  const handleUpdateStatus = async (order, nextStatus) => {
    if (nextStatus === 'view') {
      router.push({ pathname: '/tailor-order-detail', params: { orderId: order.id } });
      return;
    }

    if (nextStatus === 'support') {
      Alert.alert('Contact support', 'Please use your admin or support channel to resolve the dispute.');
      return;
    }

    if (nextStatus === 'shipped') {
      setSelectedOrder(order);
      setSheetMode('tracking');
      setTrackingNumber('');
      setCourierName('');
      return;
    }

    try {
      setBusyOrderId(order.id);
      await updateOrderStatus(order.id, nextStatus);
      updateOrderLocal(order.id, nextStatus);
    } catch (err) {
      console.error('[TailorOrdersScreen] Failed to update order status', {
        orderId: order.id,
        nextStatus,
        error: err,
      });
      Alert.alert('Could not update order', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setBusyOrderId('');
    }
  };

  const handleAccept = async (order) => {
    try {
      setBusyOrderId(order.id);
      await updateOrderStatus(order.id, 'accepted');
      updateOrderLocal(order.id, 'accepted');
    } catch (err) {
      console.error('[TailorOrdersScreen] Failed to accept order', {
        orderId: order.id,
        error: err,
      });
      Alert.alert('Could not accept order', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setBusyOrderId('');
    }
  };

  const handleDecline = (order) => {
    setSelectedOrder(order);
    setSheetMode('decline');
    setDeclineReason('');
  };

  const submitDecline = async () => {
    if (!selectedOrder) return;
    if (!declineReason.trim()) {
      Alert.alert('Reason required', 'Please enter a short reason before declining.');
      return;
    }

    try {
      setBusyOrderId(selectedOrder.id);
      await updateOrderStatus(selectedOrder.id, 'cancelled', { declineReason: declineReason.trim() });
      updateOrderLocal(selectedOrder.id, 'cancelled', { declineReason: declineReason.trim() });
      setSheetMode(null);
    } catch (err) {
      console.error('[TailorOrdersScreen] Failed to decline order', {
        orderId: selectedOrder.id,
        declineReason,
        error: err,
      });
      Alert.alert('Could not decline order', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setBusyOrderId('');
    }
  };

  const submitTracking = async () => {
    if (!selectedOrder) return;
    try {
      setBusyOrderId(selectedOrder.id);
      await updateOrderStatus(selectedOrder.id, 'shipped', {
        trackingNumber: trackingNumber.trim() || null,
        courierName: courierName.trim() || null,
      });
      updateOrderLocal(selectedOrder.id, 'shipped', {
        trackingNumber: trackingNumber.trim() || null,
        courierName: courierName.trim() || null,
      });
      setSheetMode(null);
    } catch (err) {
      console.error('[TailorOrdersScreen] Failed to mark order as shipped', {
        orderId: selectedOrder.id,
        trackingNumber,
        courierName,
        error: err,
      });
      Alert.alert('Could not update shipment', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setBusyOrderId('');
    }
  };

  const subtitle = `${counts.pending} pending / ${counts.inProgress} in progress`;

  return (
    <SafeAreaView style={styles.scaffold}>
      <LinearGradient colors={[Colors.heroDark, Colors.heroGreen]} style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <Text style={styles.headerTitle}>Vendor orders</Text>
        <Text style={styles.headerSubtitle}>{subtitle}</Text>
      </LinearGradient>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabRail} style={styles.tabShell}>
        {tabs.map((tab) => {
          const active = activeTab === tab;
          return (
            <Pressable
              key={tab}
              onPress={() => setActiveTab(tab)}
              style={[styles.tabPill, active ? styles.tabActive : styles.tabInactive]}>
              <Text style={[styles.tabText, active ? styles.tabTextActive : styles.tabTextInactive]}>{tab}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <FlatList
        data={filteredOrders}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="clipboard-outline" size={48} color={Colors.muted} />
            <Text style={styles.emptyTitle}>No orders here</Text>
            <Text style={styles.emptySubtitle}>{emptySubtitle(activeTab)}</Text>
          </View>
        }
        renderItem={({ item }) => (
          <TailorOrderCard
            order={item}
            onAccept={handleAccept}
            onDecline={handleDecline}
            onUpdateStatus={handleUpdateStatus}
            onMessage={(order) => router.push({ pathname: '/tailor-messaging', params: { orderId: order.id, customerId: order.customerId || '' } })}
          />
        )}
      />

      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      {loading ? <Text style={styles.loadingText}>Loading orders...</Text> : null}

      <Modal visible={sheetMode === 'tracking'} transparent animationType="slide" onRequestClose={() => setSheetMode(null)}>
        <Pressable style={styles.sheetBackdrop} onPress={() => setSheetMode(null)}>
          <Pressable style={styles.sheet} onPress={() => undefined}>
            <View style={styles.handle} />
            <Text style={styles.sheetTitle}>Tracking details</Text>
            <Text style={styles.sheetHint}>Add shipping information before marking this order as shipped.</Text>
            <View style={styles.sheetField}>
              <Text style={styles.sheetLabel}>Tracking number (optional)</Text>
              <TextInput value={trackingNumber} onChangeText={setTrackingNumber} placeholderTextColor={Colors.muted} style={styles.sheetInput} placeholder="Enter tracking number" />
            </View>
            <View style={styles.sheetField}>
              <Text style={styles.sheetLabel}>Courier name</Text>
              <TextInput value={courierName} onChangeText={setCourierName} placeholderTextColor={Colors.muted} style={styles.sheetInput} placeholder="e.g. DHL, GIG Logistics" />
            </View>
            <Pressable onPress={submitTracking} style={[styles.primaryButton, busyOrderId ? styles.buttonDisabled : null]}>
              <Text style={styles.primaryButtonText}>{busyOrderId ? 'Saving...' : 'Confirm shipment'}</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal visible={sheetMode === 'decline'} transparent animationType="slide" onRequestClose={() => setSheetMode(null)}>
        <Pressable style={styles.sheetBackdrop} onPress={() => setSheetMode(null)}>
          <Pressable style={styles.sheet} onPress={() => undefined}>
            <View style={styles.handle} />
            <Text style={styles.sheetTitle}>Decline order</Text>
            <Text style={styles.sheetHint}>Tell the customer why you cannot accept this order.</Text>
            <View style={styles.sheetField}>
              <Text style={styles.sheetLabel}>Reason</Text>
              <TextInput
                value={declineReason}
                onChangeText={setDeclineReason}
                placeholderTextColor={Colors.muted}
                style={[styles.sheetInput, styles.sheetMultiline]}
                placeholder="Reason for decline"
                multiline
              />
            </View>
            <Pressable onPress={submitDecline} style={[styles.primaryButton, busyOrderId ? styles.buttonDisabled : null]}>
              <Text style={styles.primaryButtonText}>{busyOrderId ? 'Updating...' : 'Decline order'}</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scaffold: {
    flex: 1,
    backgroundColor: Colors.cream,
  },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  headerTitle: {
    color: Colors.white,
    fontFamily: Typography.display,
    fontSize: 20,
  },
  headerSubtitle: {
    marginTop: 2,
    color: 'rgba(255,255,255,0.55)',
    fontFamily: Typography.body,
    fontSize: 12,
  },
  tabShell: {
    backgroundColor: Colors.cream,
  },
  tabRail: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  tabPill: {
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderWidth: 1,
  },
  tabActive: {
    backgroundColor: Colors.gold,
    borderColor: Colors.gold,
  },
  tabInactive: {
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
  list: {
    paddingHorizontal: 16,
    paddingBottom: 120,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
  },
  emptyTitle: {
    marginTop: 12,
    color: Colors.ink,
    fontFamily: Typography.display,
    fontSize: 16,
  },
  emptySubtitle: {
    marginTop: 6,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 12,
    textAlign: 'center',
  },
  loadingText: {
    position: 'absolute',
    left: 16,
    bottom: 18,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 11,
  },
  errorText: {
    position: 'absolute',
    left: 16,
    bottom: 18,
    color: Colors.error,
    fontFamily: Typography.body,
    fontSize: 11,
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 999,
    alignSelf: 'center',
    backgroundColor: Colors.creamDark,
    marginBottom: 16,
  },
  sheetTitle: {
    color: Colors.ink,
    fontFamily: Typography.display,
    fontSize: 16,
    marginBottom: 4,
  },
  sheetHint: {
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 12,
    marginBottom: 16,
  },
  sheetField: {
    marginBottom: 12,
  },
  sheetLabel: {
    marginBottom: 8,
    color: Colors.muted,
    fontFamily: Typography.bodyMedium,
    fontSize: 11,
    letterSpacing: 0.7,
  },
  sheetInput: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: Colors.ink,
    fontFamily: Typography.body,
    fontSize: 13,
  },
  sheetMultiline: {
    minHeight: 96,
    textAlignVertical: 'top',
  },
  primaryButton: {
    marginTop: 4,
    height: 52,
    borderRadius: 12,
    backgroundColor: Colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: Colors.white,
    fontFamily: Typography.bodyMedium,
    fontSize: 15,
  },
  buttonDisabled: {
    opacity: 0.75,
  },
});

export default TailorOrdersScreen;
