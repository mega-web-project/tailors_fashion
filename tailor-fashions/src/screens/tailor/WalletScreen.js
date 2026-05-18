import { useCallback, useMemo, useState } from 'react';
import { Alert, FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';
import { useAuthStore } from '@/src/stores/auth-store';
import { useVendorStore } from '@/src/store/tailorStore';
import { TransactionRow } from '@/src/components/tailor/TransactionRow';
import { formatGHS, fetchVendorTransactions, submitVendorPayoutRequest, subscribeVendorWallet, getVendorProfile } from '@/src/services/tailor.service';
import { firebaseReady } from '@/src/lib/firebase';

const payoutSchema = z.object({
  amount: z.preprocess((value) => Number(value), z.number().positive('Enter a valid amount')),
  accountName: z.string().min(1, 'Account name is required'),
  method: z.enum(['Mobile Money', 'Bank Account']),
});

const tabs = ['All', 'Credits', 'Payouts'];

function formatDate(value) {
  if (!value) return '';
  if (typeof value?.toDate === 'function') return value.toDate().toLocaleDateString('en-GH');
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('en-GH');
}

export function WalletScreen() {
  const insets = useSafeAreaInsets();
  const authUid = useAuthStore((state) => state.firebaseUid ?? state.profile?.uid);
  const tailorProfile = useVendorStore((state) => state.tailorProfile);
  const setTailorProfile = useVendorStore((state) => state.setTailorProfile);
  const wallet = useVendorStore((state) => state.wallet);
  const setWallet = useVendorStore((state) => state.setWallet);
  const activeTab = useVendorStore((state) => state.activeWalletTab);
  const setActiveTab = useVendorStore((state) => state.setActiveWalletTab);
  const transactions = useVendorStore((state) => state.transactions);
  const setTransactions = useVendorStore((state) => state.setTransactions);
  const orders = useVendorStore((state) => state.orders);
  const [loading, setLoading] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [methodOpen, setMethodOpen] = useState(false);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(payoutSchema),
    defaultValues: {
      amount: '',
      accountName: '',
      method: 'Mobile Money',
    },
  });

  useFocusEffect(
    useCallback(() => {
      let unsubscribeWallet = null;
      let mounted = true;

      const load = async () => {
        if (!authUid || !firebaseReady) {
          setLoading(false);
          return;
        }

        try {
          setLoading(true);
          const profile = await getVendorProfile(authUid);
          if (mounted && profile) {
            setTailorProfile(profile);
          }
          unsubscribeWallet = subscribeVendorWallet(authUid, (snap) => {
            if (snap) {
              setWallet(snap);
            }
          });

          const result = await fetchVendorTransactions(authUid, activeTab);
          if (mounted) {
            setTransactions(result.items || []);
            setLoading(false);
          }
        } catch (_err) {
          console.error('[WalletScreen] Failed to load wallet data', {
            authUid,
            error: _err,
          });
          if (mounted) {
            setLoading(false);
          }
        }
      };

      void load();

      return () => {
        mounted = false;
        if (unsubscribeWallet) unsubscribeWallet();
      };
    }, [activeTab, authUid, setTailorProfile, setTransactions, setWallet]),
  );

  const filteredTransactions = useMemo(() => {
    if (activeTab === 'Credits') {
      return transactions.filter((item) => item.type === 'credit');
    }
    if (activeTab === 'Payouts') {
      return transactions.filter((item) => item.type === 'payout');
    }
    return transactions;
  }, [activeTab, transactions]);

  const thisMonthTotal = useMemo(
    () =>
      (Array.isArray(transactions) ? transactions : []).reduce((total, item) => {
        if (item.type !== 'credit') return total;
        return total + Number(item.amount || 0);
      }, 0),
    [transactions],
  );

  const allTimeTotal = Number(wallet.balance || 0) + Number(wallet.pendingBalance || 0);

  const completedOrders = orders.filter((order) => order.status === 'completed').length;

  const openSheet = () => {
    reset({
      amount: '',
      accountName: tailorProfile?.payoutAccountName || tailorProfile?.accountName || '',
      method: tailorProfile?.payoutMethod || 'Mobile Money',
    });
    setSheetOpen(true);
  };

  const onSubmit = async (values) => {
    if (Number(values.amount) > Number(wallet.balance || 0)) {
      Alert.alert('Invalid amount', 'Amount must be less than or equal to your available balance.');
      return;
    }

    try {
      setSaving(true);
      await submitVendorPayoutRequest(authUid, values.amount, values.method, values.accountName);
      Alert.alert('Success', 'Payout request submitted');
      setSheetOpen(false);
    } catch (_err) {
      console.error('[WalletScreen] Failed to submit payout request', {
        authUid,
        values,
        error: _err,
      });
      Alert.alert('Could not submit request', _err instanceof Error ? _err.message : 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.scaffold}>
      <LinearGradient colors={[Colors.heroDark, Colors.heroGreen]} style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <Text style={styles.headerLabel}>My Wallet</Text>
        <Text style={styles.balance}>{formatGHS(wallet.balance || 0)}</Text>
        <Text style={styles.subLabel}>Available balance</Text>

        <View style={styles.statsRow}>
          <View style={styles.statTile}>
            <Text style={styles.statValue}>{formatGHS(thisMonthTotal)}</Text>
            <Text style={styles.statLabel}>This month</Text>
          </View>
          <View style={styles.statTile}>
            <Text style={styles.statValue}>{formatGHS(allTimeTotal)}</Text>
            <Text style={styles.statLabel}>All time</Text>
          </View>
          <View style={styles.statTile}>
            <Text style={styles.statValue}>{completedOrders} orders</Text>
            <Text style={styles.statLabel}>Completed</Text>
          </View>
        </View>

        <Pressable onPress={openSheet} style={styles.requestButton}>
          <Text style={styles.requestButtonText}>Request payout</Text>
        </Pressable>
      </LinearGradient>

      <View style={styles.tabWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabRail}>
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
      </View>

      <FlatList
        data={filteredTransactions}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="wallet-outline" size={48} color={Colors.muted} />
            <Text style={styles.emptyTitle}>No transactions yet</Text>
            <Text style={styles.emptySubtitle}>Complete orders to start earning</Text>
          </View>
        }
        renderItem={({ item }) => (
          <TransactionRow
            transaction={{
              title: item.title || (item.type === 'credit' ? 'Order credit' : 'Payout'),
              date: formatDate(item.createdAt),
              amount: item.amount || 0,
              type: item.type,
            }}
          />
        )}
      />

      {loading ? <Text style={styles.loadingText}>Loading wallet...</Text> : null}

      <Modal visible={sheetOpen} transparent animationType="slide" onRequestClose={() => setSheetOpen(false)}>
        <Pressable style={styles.sheetBackdrop} onPress={() => setSheetOpen(false)}>
          <Pressable style={styles.sheet} onPress={() => undefined}>
            <View style={styles.handle} />
            <Text style={styles.sheetTitle}>Request payout</Text>
            <Text style={styles.sheetBalance}>Available: {formatGHS(wallet.balance || 0)}</Text>
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Amount (GHS)</Text>
              <Controller
                control={control}
                name="amount"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    value={String(value)}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    keyboardType="decimal-pad"
                    placeholder="Enter amount"
                    placeholderTextColor={Colors.muted}
                    style={[styles.input, errors.amount ? styles.inputError : null]}
                  />
                )}
              />
              {errors.amount ? <Text style={styles.fieldError}>{errors.amount.message}</Text> : null}
            </View>

            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Account name</Text>
              <Controller
                control={control}
                name="accountName"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    placeholder="Account name"
                    placeholderTextColor={Colors.muted}
                    style={[styles.input, errors.accountName ? styles.inputError : null]}
                  />
                )}
              />
              {errors.accountName ? <Text style={styles.fieldError}>{errors.accountName.message}</Text> : null}
            </View>

            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Pay to</Text>
              <Pressable onPress={() => setMethodOpen(true)} style={styles.dropdown}>
                <Controller
                  control={control}
                  name="method"
                  render={({ field: { onChange, value } }) => (
                    <>
                      <Text style={styles.dropdownText}>{value}</Text>
                      <Ionicons name="chevron-down" size={16} color={Colors.muted} />
                      <Modal visible={methodOpen} transparent animationType="fade" onRequestClose={() => setMethodOpen(false)}>
                        <Pressable style={styles.methodBackdrop} onPress={() => setMethodOpen(false)}>
                          <View style={styles.methodSheet}>
                            {['Mobile Money', 'Bank Account'].map((item) => (
                              <Pressable
                                key={item}
                                onPress={() => {
                                  onChange(item);
                                  setMethodOpen(false);
                                }}
                                style={styles.methodRow}>
                                <Text style={styles.methodText}>{item}</Text>
                              </Pressable>
                            ))}
                          </View>
                        </Pressable>
                      </Modal>
                    </>
                  )}
                />
              </Pressable>
            </View>

            <View style={styles.noticeBox}>
              <Text style={styles.noticeText}>Payouts are processed within 1-2 business days after admin approval.</Text>
            </View>

            <Pressable
              onPress={handleSubmit(onSubmit)}
              disabled={saving}
              style={[styles.submitButton, saving ? styles.buttonDisabled : null]}>
              <Text style={styles.submitButtonText}>{saving ? 'Submitting...' : 'Submit payout request'}</Text>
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
    paddingBottom: 28,
  },
  headerLabel: {
    color: 'rgba(255,255,255,0.55)',
    fontFamily: Typography.body,
    fontSize: 13,
  },
  balance: {
    marginTop: 4,
    color: Colors.white,
    fontFamily: Typography.display,
    fontSize: 32,
  },
  subLabel: {
    marginTop: 2,
    color: 'rgba(255,255,255,0.45)',
    fontFamily: Typography.body,
    fontSize: 11,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  statTile: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderRadius: 12,
    padding: 12,
  },
  statValue: {
    color: Colors.white,
    fontFamily: Typography.display,
    fontSize: 16,
  },
  statLabel: {
    marginTop: 2,
    color: 'rgba(255,255,255,0.55)',
    fontFamily: Typography.body,
    fontSize: 10,
  },
  requestButton: {
    marginTop: 16,
    height: 48,
    borderRadius: 12,
    backgroundColor: Colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  requestButtonText: {
    color: Colors.white,
    fontFamily: Typography.bodyMedium,
    fontSize: 15,
  },
  tabWrap: {
    paddingVertical: 10,
    backgroundColor: Colors.cream,
  },
  tabRail: {
    paddingHorizontal: 16,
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
    paddingBottom: 100,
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
    fontSize: 15,
  },
  emptySubtitle: {
    marginTop: 6,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 12,
  },
  loadingText: {
    position: 'absolute',
    left: 16,
    bottom: 18,
    color: Colors.muted,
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
    backgroundColor: Colors.creamDark,
    alignSelf: 'center',
    marginBottom: 16,
  },
  sheetTitle: {
    color: Colors.ink,
    fontFamily: Typography.display,
    fontSize: 16,
    marginBottom: 4,
  },
  sheetBalance: {
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 12,
    marginBottom: 14,
  },
  field: {
    marginBottom: 12,
  },
  fieldLabel: {
    marginBottom: 8,
    color: Colors.muted,
    fontFamily: Typography.bodyMedium,
    fontSize: 11,
    letterSpacing: 0.7,
  },
  input: {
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
  inputError: {
    borderColor: Colors.error,
  },
  fieldError: {
    marginTop: 6,
    color: Colors.error,
    fontFamily: Typography.body,
    fontSize: 11,
  },
  dropdown: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
    borderRadius: 12,
    minHeight: 52,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dropdownText: {
    color: Colors.ink,
    fontFamily: Typography.body,
    fontSize: 13,
  },
  methodBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.25)',
    justifyContent: 'flex-end',
  },
  methodSheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 12,
  },
  methodRow: {
    paddingVertical: 12,
  },
  methodText: {
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
    fontSize: 13,
  },
  noticeBox: {
    backgroundColor: Colors.goldPale,
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
  },
  noticeText: {
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 11,
  },
  submitButton: {
    height: 52,
    borderRadius: 12,
    backgroundColor: Colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonText: {
    color: Colors.white,
    fontFamily: Typography.bodyMedium,
    fontSize: 15,
  },
  buttonDisabled: {
    opacity: 0.75,
  },
});

export default WalletScreen;
