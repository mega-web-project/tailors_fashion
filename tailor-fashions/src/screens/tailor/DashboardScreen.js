import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { SectionLabel } from '@/src/components/shared/SectionLabel';
import { EarningsRow } from '@/src/components/tailor/EarningsRow';
import { MetricTile } from '@/src/components/tailor/MetricTile';
import { QuickActionCard } from '@/src/components/tailor/QuickActionCard';
import { fetchVendorTransactions, formatGHS, getVendorProfile, subscribeVendorOrders, subscribeVendorWallet, updateOrderStatus } from '@/src/services/tailor.service';
import { getOnboardingResumeStep } from '@/src/lib/onboarding';
import { useVendorStore } from '@/src/store/tailorStore';
import { useAuthStore } from '@/src/stores/auth-store';
import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';

function normalizeDate(value) {
  if (!value) return null;
  if (typeof value?.toDate === 'function') return value.toDate();
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function isCurrentMonth(value) {
  const date = normalizeDate(value);
  if (!date) return false;
  const now = new Date();
  return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
}

function formatDateLabel(value) {
  const date = normalizeDate(value);
  if (!date) return '';
  return date.toLocaleDateString('en-GH', { month: 'short', day: 'numeric' });
}

export function DashboardScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const authUid = useAuthStore((state) => state.firebaseUid ?? state.profile?.uid);
  const profileFromAuth = useAuthStore((state) => state.profile);
  const tailorProfile = useVendorStore((state) => state.tailorProfile);
  const setTailorProfile = useVendorStore((state) => state.setTailorProfile);
  const wallet = useVendorStore((state) => state.wallet);
  const setWallet = useVendorStore((state) => state.setWallet);
  const orders = useVendorStore((state) => state.orders);
  const setOrders = useVendorStore((state) => state.setOrders);
  const unreadNotifications = useVendorStore((state) => state.unreadNotifications);
  const setUnreadNotifications = useVendorStore((state) => state.setUnreadNotifications);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useFocusEffect(
    useCallback(() => {
      let unsubscribeOrders = null;
      let unsubscribeWallet = null;
      let mounted = true;

      const sync = async () => {
        if (!authUid) {
          setLoading(false);
          return;
        }

        try {
          setLoading(true);
          setError('');

          const profile = await getVendorProfile(authUid);
          if (mounted && profile) {
            setTailorProfile(profile);
            setUnreadNotifications(profile.unreadNotifications ?? unreadNotifications ?? 0);
          }

          unsubscribeOrders = subscribeVendorOrders(authUid, (items) => {
            setOrders(items);
          });
          unsubscribeWallet = subscribeVendorWallet(authUid, (snap) => {
            if (snap) {
              setWallet(snap);
            }
          });

          const result = await fetchVendorTransactions(authUid, 'all');
          if (mounted) {
            setTransactions((result.items || []).slice(0, 5));
          }
        } catch (err) {
          console.error('[DashboardScreen] Failed to load vendor dashboard', { authUid, error: err });
          if (mounted) {
            setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
          }
        } finally {
          if (mounted) {
            setLoading(false);
          }
        }
      };

      void sync();

      return () => {
        mounted = false;
        if (unsubscribeOrders) unsubscribeOrders();
        if (unsubscribeWallet) unsubscribeWallet();
      };
    }, [authUid, setOrders, setTailorProfile, setUnreadNotifications, setWallet, unreadNotifications]),
  );

  const profile = tailorProfile ?? profileFromAuth;
  const setupIncomplete = Boolean(profile && !profile.profileComplete);
  const activeOrders = useMemo(
    () => orders.filter((order) => ['pending', 'accepted', 'in_progress', 'shipped'].includes(order.status)),
    [orders],
  );
  const monthlyCompletedCount = useMemo(
    () => orders.filter((order) => order.status === 'completed' && isCurrentMonth(order.updatedAt ?? order.createdAt)).length,
    [orders],
  );
  const monthlyRevenue = useMemo(
    () =>
      (Array.isArray(transactions) ? transactions : []).reduce((total, transaction) => {
        if (!isCurrentMonth(transaction.createdAt)) {
          return total;
        }
        return total + Number(transaction.amount || 0);
      }, 0),
    [transactions],
  );
  const pendingPayout = Number(wallet?.pendingBalance ?? 0);

  const handleQuickAction = (route) => router.push(route);
  const pendingOrders = activeOrders.filter((order) => ['pending', 'accepted'].includes(order.status));

  const revenueRows = (Array.isArray(transactions) ? transactions : []).map((transaction) => ({
    id: transaction.id,
    title: transaction.title || transaction.dressTitle || 'Transaction',
    date: formatDateLabel(transaction.createdAt),
    amount: transaction.amount ?? 0,
    type: transaction.type,
  }));

  const activeOrdersCount = activeOrders.length;

  return (
    <SafeAreaView style={styles.scaffold}>
      <LinearGradient
        colors={[Colors.heroDark, Colors.heroGreen]}
        style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <View style={styles.topRow}>
          <View>
            <Text style={styles.greeting}>Good morning,</Text>
            <Text style={styles.shopName}>{profile?.shopName || profile?.fullName || 'Service Studio'}</Text>
          </View>
          <View style={styles.headerActions}>
            <Pressable onPress={() => router.push('/tailor-messaging')} style={styles.iconButton}>
              <Ionicons name="chatbubble-ellipses-outline" size={20} color={Colors.white} />
            </Pressable>
            <Pressable onPress={() => router.push('/notifications')} style={styles.iconButton}>
              <Ionicons name="notifications-outline" size={22} color={Colors.white} />
              {Number(unreadNotifications || 0) > 0 ? <View style={styles.badge} /> : null}
            </Pressable>
          </View>
        </View>

        {profile?.isVerified === false ? (
          <View style={styles.reviewBanner}>
            <Ionicons name="time-outline" size={14} color={Colors.goldLight} />
            <Text style={styles.reviewText}>Shop under review - we will notify you within 24 hours</Text>
          </View>
        ) : null}

        {pendingPayout > 0 ? (
          <View style={styles.payoutBanner}>
            <View style={styles.payoutCopy}>
              <Text style={styles.payoutTitle}>Reserved payout</Text>
              <Text style={styles.payoutText}>
                You have {formatGHS(pendingPayout)} waiting for customer confirmation.
              </Text>
            </View>
            <Text style={styles.payoutAmount}>{formatGHS(pendingPayout)}</Text>
          </View>
        ) : null}

        <View style={styles.statsRow}>
          <MetricTile value={formatGHS(wallet?.balance ?? 0)} label="Total earnings" bg="rgba(255,255,255,0.10)" valueColor={Colors.white} />
          <MetricTile value={String(activeOrdersCount)} label="Active orders" bg="rgba(255,255,255,0.10)" valueColor={Colors.white} />
          <MetricTile
            value={`${Number(profile?.rating ?? 0).toFixed(1)} *`}
            label="Rating"
            bg="rgba(255,255,255,0.10)"
            valueColor={Colors.white}
          />
        </View>
      </LinearGradient>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}>
        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator color={Colors.gold} />
          </View>
        ) : null}

        {error ? (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle-outline" size={14} color={Colors.error} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {setupIncomplete ? (
          <Pressable
            onPress={() =>
              router.push({
                pathname: '/vendor',
                params: { step: String(getOnboardingResumeStep(profile)) },
              })
            }
            style={styles.setupBanner}>
            <View style={styles.setupCopy}>
              <Text style={styles.setupTitle}>Setup incomplete</Text>
              <Text style={styles.setupText}>
                Finish your business details, portfolio, and payout setup to unlock the full vendor experience.
              </Text>
            </View>
            <View style={styles.setupAction}>
              <Text style={styles.setupActionText}>Continue</Text>
              <Ionicons name="chevron-forward" size={14} color={Colors.gold} />
            </View>
          </Pressable>
        ) : null}

        <SectionLabel text="Quick actions" />
        <View style={styles.grid}>
          <QuickActionCard icon="shirt-outline" label="Add listing" onPress={() => handleQuickAction('/tailor-add-listing')} />
          <QuickActionCard icon="clipboard-outline" label="View orders" onPress={() => handleQuickAction('/tailor-orders')} />
          <QuickActionCard icon="wallet-outline" label="My wallet" onPress={() => handleQuickAction('/tailor-wallet')} />
          <QuickActionCard icon="storefront-outline" label="Edit shop" onPress={() => handleQuickAction('/tailor-shop')} />
        </View>

        <SectionLabel text="Needs your attention" />
        <FlatList
          data={pendingOrders}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.pendingRail}
          ListEmptyComponent={
            <View style={styles.emptyRail}>
              <Text style={styles.emptyRailTitle}>No pending orders</Text>
              <Text style={styles.emptyRailText}>New requests will appear here as customers place them.</Text>
            </View>
          }
          renderItem={({ item }) => (
            <Pressable style={styles.pendingCard} onPress={() => router.push({ pathname: '/tailor-order-detail', params: { orderId: item.id } })}>
              <View style={styles.pendingTopRow}>
                {item.thumbnail || item.photos?.[0] ? (
                  <View style={styles.pendingThumb} />
                ) : (
                  <View style={styles.pendingThumb} />
                )}
                <View style={styles.pendingBadgeWrap}>
                  <Ionicons name="time-outline" size={12} color={Colors.pendingText} />
                  <Text style={styles.pendingBadgeText}>{item.status === 'accepted' ? 'Accepted' : 'Pending'}</Text>
                </View>
              </View>
              <Text style={styles.pendingTitle} numberOfLines={1}>
                {item.title || item.dressTitle || 'Order request'}
              </Text>
              <Text style={styles.pendingCustomer} numberOfLines={1}>
                {item.customer?.name || item.customerName || 'Customer'}
              </Text>
              <Text style={styles.pendingPrice}>{formatGHS(item.totalAmount ?? item.price ?? 0)}</Text>
              <Text style={styles.pendingTime}>{formatDateLabel(item.createdAt)}</Text>
              <Pressable
                style={styles.pendingAction}
                onPress={async () => {
                  try {
                    await updateOrderStatus(item.id, item.status === 'pending' ? 'accepted' : 'in_progress');
                  } catch (err) {
                    console.error('[DashboardScreen] Failed to update order from pending card', {
                      orderId: item.id,
                      nextStatus: item.status === 'pending' ? 'accepted' : 'in_progress',
                      error: err,
                    });
                    Alert.alert('Update failed', err instanceof Error ? err.message : 'Please try again.');
                  }
                }}>
                <Text style={styles.pendingActionText}>{item.status === 'pending' ? 'Accept order' : 'Update status'}</Text>
              </Pressable>
            </Pressable>
          )}
        />

        <SectionLabel text="Recent earnings" />
        <View style={styles.card}>
          {revenueRows.length > 0 ? (
            revenueRows.map((transaction) => <EarningsRow key={transaction.id} transaction={transaction} />)
          ) : (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyRailTitle}>No earnings yet</Text>
              <Text style={styles.emptyRailText}>
                Completed orders will show up here once payment clears. Reserved payouts appear above while the customer confirms delivery.
              </Text>
            </View>
          )}
        </View>

        <SectionLabel text="This month" />
        <View style={styles.metricsRow}>
          <MetricTile value={String(monthlyCompletedCount)} label="Orders completed" />
          <MetricTile value={formatGHS(monthlyRevenue)} label="Revenue earned" />
        </View>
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
    paddingBottom: 24,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  greeting: {
    color: 'rgba(255,255,255,0.55)',
    fontFamily: Typography.body,
    fontSize: 12,
  },
  shopName: {
    color: Colors.white,
    fontFamily: Typography.display,
    fontSize: 20,
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconButton: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: 1,
    right: 1,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.gold,
  },
  reviewBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
    backgroundColor: 'rgba(201,151,58,0.15)',
    borderRadius: 10,
    padding: 10,
  },
  reviewText: {
    flex: 1,
    color: 'rgba(255,255,255,0.7)',
    fontFamily: Typography.body,
    fontSize: 11,
  },
  payoutBanner: {
    marginTop: 14,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  payoutCopy: {
    flex: 1,
    gap: 3,
  },
  payoutTitle: {
    color: Colors.white,
    fontFamily: Typography.bodyMedium,
    fontSize: 13,
  },
  payoutText: {
    color: 'rgba(255,255,255,0.7)',
    fontFamily: Typography.body,
    fontSize: 11,
    lineHeight: 16,
  },
  payoutAmount: {
    color: Colors.goldLight,
    fontFamily: Typography.display,
    fontSize: 16,
    textAlign: 'right',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  loadingWrap: {
    marginTop: 18,
  },
  errorBanner: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    backgroundColor: Colors.errorPale,
    borderRadius: 10,
    padding: 10,
    marginTop: 12,
  },
  errorText: {
    flex: 1,
    color: Colors.error,
    fontFamily: Typography.body,
    fontSize: 11,
  },
  setupBanner: {
    marginTop: 14,
    marginBottom: 8,
    backgroundColor: Colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    shadowColor: Colors.ink,
    shadowOpacity: 0.04,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
  setupCopy: {
    flex: 1,
    gap: 4,
  },
  setupTitle: {
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
    fontSize: 14,
  },
  setupText: {
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 12,
    lineHeight: 18,
  },
  setupAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  setupActionText: {
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
    fontSize: 12,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  pendingRail: {
    paddingRight: 16,
  },
  pendingCard: {
    width: 220,
    backgroundColor: Colors.white,
    borderRadius: 12,
    borderWidth: 0.5,
    borderColor: Colors.goldBorder,
    padding: 12,
    marginRight: 10,
  },
  pendingTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  pendingThumb: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: Colors.creamDark,
  },
  pendingBadgeWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.pendingBg,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  pendingBadgeText: {
    color: Colors.pendingText,
    fontFamily: Typography.bodyMedium,
    fontSize: 10,
  },
  pendingTitle: {
    marginTop: 8,
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
    fontSize: 13,
  },
  pendingCustomer: {
    marginTop: 2,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 11,
  },
  pendingPrice: {
    marginTop: 4,
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
    fontSize: 13,
  },
  pendingTime: {
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 10,
    marginTop: 2,
  },
  pendingAction: {
    marginTop: 10,
    height: 34,
    borderRadius: 12,
    backgroundColor: Colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pendingActionText: {
    color: Colors.white,
    fontFamily: Typography.bodyMedium,
    fontSize: 12,
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    borderWidth: 0.5,
    borderColor: Colors.goldBorder,
    padding: 14,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  emptyRail: {
    width: 220,
    backgroundColor: Colors.white,
    borderRadius: 12,
    borderWidth: 0.5,
    borderColor: Colors.goldBorder,
    padding: 12,
    marginRight: 10,
  },
  emptyRailTitle: {
    color: Colors.ink,
    fontFamily: Typography.display,
    fontSize: 16,
  },
  emptyRailText: {
    marginTop: 6,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 12,
  },
});

export default DashboardScreen;
