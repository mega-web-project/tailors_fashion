import { useCallback, useMemo } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';
import { useAuthStore } from '@/src/stores/auth-store';
import { useVendorStore } from '@/src/store/tailorStore';
import StatusBadgeView from '@/src/components/tailor/StatusBadge';
import OrderTimelineView from '@/src/components/tailor/OrderTimeline';
import { formatGHS, subscribeVendorOrders } from '@/src/services/tailor.service';

function normalizeDate(value) {
  if (!value) return '';
  if (typeof value?.toDate === 'function') return value.toDate().toLocaleDateString('en-GH');
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('en-GH');
}

function Cell({ label, value }) {
  return (
    <View style={styles.cell}>
      <Text style={styles.cellValue}>{value ?? '--'}</Text>
      <Text style={styles.cellLabel}>{label.toUpperCase()}</Text>
    </View>
  );
}

export function OrderDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams();
  const authUid = useAuthStore((state) => state.firebaseUid ?? state.profile?.uid);
  const orders = useVendorStore((state) => state.orders);
  const setOrders = useVendorStore((state) => state.setOrders);

  const orderId = Array.isArray(params.orderId) ? params.orderId[0] : params.orderId;

  useFocusEffect(
    useCallback(() => {
      let unsubscribe = null;

      if (!authUid) {
        return undefined;
      }

      unsubscribe = subscribeVendorOrders(authUid, (items) => {
        setOrders(items);
      });

      return () => {
        if (unsubscribe) unsubscribe();
      };
    }, [authUid, setOrders]),
  );

  const order = useMemo(() => orders.find((item) => item.id === orderId) || orders[0] || null, [orderId, orders]);

  if (!order) {
    return (
      <SafeAreaView style={styles.scaffold}>
        <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="chevron-back" size={18} color={Colors.ink} />
          </Pressable>
          <Text style={styles.headerTitle}>Vendor order details</Text>
        </View>
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>No order selected</Text>
        </View>
      </SafeAreaView>
    );
  }

  const measurement = order.measurementProfile || order.measurements || {};
  const customImages = order.referenceImages || order.customImages || [];
  const platformFee = Number(order.platformFee ?? ((Number(order.totalAmount ?? order.price ?? 0) * 10) / 100));
  const earnings = Number(order.tailorEarns ?? (Number(order.totalAmount ?? order.price ?? 0) - platformFee));

  return (
    <SafeAreaView style={styles.scaffold}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="chevron-back" size={18} color={Colors.ink} />
        </Pressable>
        <Text style={styles.headerTitle}>Vendor order #{String(order.orderNumber || order.id).slice(0, 5)}</Text>
        <StatusBadgeView status={order.status} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <View style={styles.summaryRow}>
            {order.thumbnail || order.photos?.[0] ? (
              <Image
                source={{ uri: order.thumbnail || order.photos?.[0] }}
                style={styles.summaryImage}
                placeholder={{ color: Colors.creamDark }}
                contentFit="cover"
              />
            ) : (
              <View style={styles.summaryImage} />
            )}
            <View style={styles.summaryBody}>
              <Text style={styles.dressName}>{order.title || order.dressTitle || 'Custom order'}</Text>
              <Text style={styles.customerName}>From {order.customer?.name || order.customerName || 'Customer'}</Text>
              <View style={styles.badgeRow}>
                {order.type === 'custom' ? (
                  <View style={styles.orderTypeBadge}>
                    <Text style={styles.orderTypeText}>Custom order</Text>
                  </View>
                ) : null}
                <StatusBadgeView status={order.status} />
              </View>
              <Text style={styles.price}>{formatGHS(order.totalAmount ?? order.price ?? 0)}</Text>
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Order timeline</Text>
          <OrderTimelineView
            currentStatus={order.status}
            timelineDates={{
              pending: normalizeDate(order.createdAt),
              accepted: normalizeDate(order.acceptedAt || order.updatedAt),
              in_progress: normalizeDate(order.inProgressAt || order.updatedAt),
              shipped: normalizeDate(order.shippedAt || order.updatedAt),
              completed: normalizeDate(order.completedAt || order.updatedAt),
            }}
          />
        </View>

        {order.measurementProfileId || Object.keys(measurement).length > 0 ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Customer measurements</Text>
            <View style={styles.grid}>
              <Cell label="Bust" value={measurement.bust ?? measurement.chest} />
              <Cell label="Waist" value={measurement.waist} />
              <Cell label="Hips" value={measurement.hips ?? measurement.hip} />
              <Cell label="Shoulder" value={measurement.shoulder} />
              <Cell label="Height" value={measurement.height} />
              <Cell label="Inseam" value={measurement.inseam} />
            </View>
          </View>
        ) : null}

        {order.customDescription ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Style request</Text>
            <Text style={styles.description}>{order.customDescription}</Text>
            {customImages.length > 0 ? (
              <FlatList
                data={customImages}
                horizontal
                showsHorizontalScrollIndicator={false}
                keyExtractor={(item, index) => `${item}-${index}`}
                contentContainerStyle={styles.imageRail}
                renderItem={({ item }) => <Image source={{ uri: item }} style={styles.referenceImage} placeholder={{ color: Colors.creamDark }} contentFit="cover" />}
              />
            ) : null}
          </View>
        ) : null}

        <View style={styles.breakdownCard}>
          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>Order value</Text>
            <Text style={styles.breakdownValue}>{formatGHS(order.totalAmount ?? order.price ?? 0)}</Text>
          </View>
          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>Platform fee</Text>
            <Text style={styles.breakdownError}>- {formatGHS(platformFee)}</Text>
          </View>
          <View style={styles.breakdownDivider} />
          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownEarningsLabel}>Your earnings</Text>
            <Text style={styles.breakdownEarnings}>{formatGHS(earnings)}</Text>
          </View>
        </View>

        <Pressable
          onPress={() => router.push({ pathname: '/tailor-messaging', params: { orderId: order.id, customerId: order.customerId || '' } })}
          style={styles.outlineButton}>
          <Text style={styles.outlineButtonText}>Message {order.customer?.name || order.customerName || 'Customer'}</Text>
        </Pressable>
      </ScrollView>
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
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    color: Colors.ink,
    fontFamily: Typography.display,
    fontSize: 16,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  card: {
    backgroundColor: Colors.white,
    borderWidth: 0.5,
    borderColor: Colors.goldBorder,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 12,
  },
  summaryImage: {
    width: 80,
    height: 80,
    borderRadius: 10,
    backgroundColor: Colors.creamDark,
  },
  summaryBody: {
    flex: 1,
  },
  dressName: {
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
    fontSize: 15,
  },
  customerName: {
    marginTop: 2,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 12,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
    marginTop: 6,
  },
  orderTypeBadge: {
    backgroundColor: Colors.progressBg,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  orderTypeText: {
    color: Colors.progressText,
    fontFamily: Typography.bodyMedium,
    fontSize: 10,
  },
  price: {
    marginTop: 6,
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
    fontSize: 16,
  },
  sectionTitle: {
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
    fontSize: 13,
    marginBottom: 12,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  cell: {
    width: '31.5%',
    backgroundColor: Colors.goldPale,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  cellValue: {
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
    fontSize: 14,
  },
  cellLabel: {
    marginTop: 2,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 10,
  },
  description: {
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 13,
    lineHeight: 20,
  },
  imageRail: {
    paddingTop: 10,
    gap: 8,
  },
  referenceImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    backgroundColor: Colors.creamDark,
    marginRight: 8,
  },
  breakdownCard: {
    backgroundColor: Colors.goldPale,
    borderWidth: 0.5,
    borderColor: Colors.goldBorder,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  breakdownLabel: {
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 13,
  },
  breakdownValue: {
    color: Colors.ink,
    fontFamily: Typography.body,
    fontSize: 13,
  },
  breakdownError: {
    color: Colors.error,
    fontFamily: Typography.body,
    fontSize: 13,
  },
  breakdownDivider: {
    height: 0.5,
    backgroundColor: Colors.goldBorder,
    marginVertical: 4,
  },
  breakdownEarningsLabel: {
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
    fontSize: 15,
  },
  breakdownEarnings: {
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
    fontSize: 15,
  },
  outlineButton: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
    borderRadius: 12,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineButtonText: {
    color: Colors.inkSoft,
    fontFamily: Typography.bodyMedium,
    fontSize: 14,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    color: Colors.ink,
    fontFamily: Typography.display,
    fontSize: 16,
  },
});

export default OrderDetailScreen;
