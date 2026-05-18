import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useCustomerStore } from '@/src/store/customerStore';
import { confirmCustomerOrderReceived } from '@/src/services/order.service';
import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';

const statusMap = {
  pending: { bg: Colors.pendingBg, text: Colors.pendingText, label: 'Pending' },
  accepted: { bg: Colors.pendingBg, text: Colors.pendingText, label: 'Accepted' },
  in_progress: { bg: Colors.progressBg, text: Colors.progressText, label: 'In progress' },
  shipped: { bg: Colors.shippedBg, text: Colors.shippedText, label: 'Shipped' },
  completed: { bg: '#E1F5EE', text: Colors.tealText, label: 'Delivered' },
  cancelled: { bg: Colors.errorPale, text: '#993C1D', label: 'Cancelled' },
  disputed: { bg: Colors.errorPale, text: '#993C1D', label: 'Disputed' },
};

export function OrderDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const orderId = Array.isArray(params?.orderId) ? params.orderId[0] : params?.orderId;
  const order = useCustomerStore((state) => state.getOrderById(orderId));
  const updateOrderStatusLocal = useCustomerStore((state) => state.updateOrderStatusLocal);

  const status = order ? statusMap[order.status] ?? statusMap.pending : statusMap.pending;
  const progressLabel = order?.statusMessage || order?.status.replace('_', ' ');

  const amountText = useMemo(() => {
    if (!order) return '';
    return `GHS ${Number(order.totalAmount || 0).toLocaleString('en-GH', { minimumFractionDigits: 2 })}`;
  }, [order]);

  const confirmReceipt = async () => {
    if (!order) return;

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

  return (
    <SafeAreaView style={styles.scaffold}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="chevron-back" size={20} color={Colors.ink} />
        </Pressable>
        <View>
          <Text style={styles.headerTitle}>Order details</Text>
          <Text style={styles.headerSubtitle}>{order?.id || 'Order not found'}</Text>
        </View>
      </View>

      {!order ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>Order not found</Text>
          <Text style={styles.emptySubtitle}>This order could not be loaded. Please return to your orders list.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.card}>
            <Image source={{ uri: order.thumbnail }} style={styles.thumbnail} />
            <View style={styles.metaRow}>
              <View style={[styles.statusBadge, { backgroundColor: status.bg }]}> 
                <Text style={[styles.statusText, { color: status.text }]}>{status.label}</Text>
              </View>
              <Text style={styles.amount}>{amountText}</Text>
            </View>

            <Text style={styles.name}>{order.dressTitle}</Text>
            <Text style={styles.tailor}>Tailor: {order.tailorName}</Text>
            <Text style={styles.date}>Placed: {order.createdAt}</Text>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Order progress</Text>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${order.progress ?? 0}%` }]} />
              </View>
              <Text style={styles.sectionSubtitle}>Step {order.step || 1} of 5</Text>
              <Text style={styles.statusMessage}>{progressLabel}</Text>
              {order.status === 'shipped' ? (
                <Pressable onPress={confirmReceipt} style={styles.confirmButton}>
                  <Text style={styles.confirmButtonText}>Confirm received</Text>
                </Pressable>
              ) : null}
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Order summary</Text>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Order status</Text>
                <Text style={styles.detailValue}>{status.label}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Order ID</Text>
                <Text style={styles.detailValue}>{order.id}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Tailor</Text>
                <Text style={styles.detailValue}>{order.tailorName}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Total amount</Text>
                <Text style={styles.detailValue}>{amountText}</Text>
              </View>
            </View>
          </View>
        </ScrollView>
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderColor: Colors.goldBorder,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.cream,
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: Typography.display,
    color: Colors.ink,
  },
  headerSubtitle: {
    marginTop: 2,
    fontSize: 12,
    color: Colors.muted,
    fontFamily: Typography.body,
  },
  content: {
    padding: 16,
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 16,
    gap: 16,
  },
  thumbnail: {
    width: '100%',
    height: 204,
    borderRadius: 14,
    backgroundColor: Colors.creamDark,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  statusBadge: {
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  statusText: {
    fontSize: 12,
    fontFamily: Typography.bodyMedium,
  },
  amount: {
    fontSize: 14,
    fontFamily: Typography.bodyMedium,
    color: Colors.gold,
  },
  name: {
    fontSize: 18,
    fontFamily: Typography.display,
    color: Colors.ink,
  },
  tailor: {
    fontSize: 13,
    color: Colors.muted,
    fontFamily: Typography.body,
  },
  date: {
    marginTop: 2,
    fontSize: 12,
    color: Colors.muted,
    fontFamily: Typography.body,
  },
  section: {
    gap: 8,
  },
  sectionTitle: {
    fontSize: 14,
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: Colors.muted,
    fontFamily: Typography.body,
  },
  statusMessage: {
    marginTop: 6,
    fontSize: 12,
    color: Colors.ink,
    fontFamily: Typography.body,
  },
  progressTrack: {
    width: '100%',
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.creamDark,
    overflow: 'hidden',
  },
  progressFill: {
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.gold,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  detailLabel: {
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 12,
  },
  detailValue: {
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
    fontSize: 12,
    textAlign: 'right',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  emptyTitle: {
    fontSize: 16,
    color: Colors.ink,
    fontFamily: Typography.display,
  },
  emptySubtitle: {
    marginTop: 8,
    fontSize: 12,
    color: Colors.muted,
    fontFamily: Typography.body,
    textAlign: 'center',
  },
});

export default OrderDetailScreen;
