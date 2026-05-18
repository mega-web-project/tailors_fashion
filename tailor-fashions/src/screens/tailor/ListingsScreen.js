import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { collection, onSnapshot, query, where } from 'firebase/firestore';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';
import { useAuthStore } from '@/src/stores/auth-store';
import { useVendorStore } from '@/src/store/tailorStore';
import { ListingCard } from '@/src/components/tailor/ListingCard';
import {
  formatGHS,
  deleteListing,
  toggleVendorListingAvailability,
} from '@/src/services/tailor.service';
import { getFirebaseFirestore, firebaseReady } from '@/src/lib/firebase';

// ─── Constants ─────────────────────────────────────────────────────────────────

const FILTERS = [
  'All',
  'Available',
  'Out of stock',
  'Ankara',
  'Bridal',
  'Kente',
  'Corporate',
  'Traditional',
];

// ─── Helpers ───────────────────────────────────────────────────────────────────

function toMillis(value) {
  if (!value) return 0;
  if (typeof value?.toDate === 'function') return value.toDate().getTime();
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? 0 : parsed.getTime();
}

// ─── Sub-components ────────────────────────────────────────────────────────────

function FilterChip({ label, active, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.filterChip,
        active ? styles.filterChipActive : styles.filterChipInactive,
      ]}
    >
      <Text
        style={[
          styles.filterChipText,
          active ? styles.filterChipTextActive : styles.filterChipTextInactive,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function EmptyState({ onAdd }) {
  return (
    <View style={styles.emptyState}>
      <View style={styles.emptyIconCircle}>
        <Ionicons name="shirt-outline" size={36} color={Colors.muted} />
      </View>
      <Text style={styles.emptyTitle}>No listings yet</Text>
      <Text style={styles.emptySubtitle}>
        Add your first dress to start receiving orders
      </Text>
      <Pressable onPress={onAdd} style={styles.emptyBtn}>
        <Text style={styles.emptyBtnText}>Add your first listing</Text>
      </Pressable>
    </View>
  );
}

function LoadingState() {
  return (
    <View style={styles.centeredState}>
      <ActivityIndicator size="small" color={Colors.gold} />
      <Text style={styles.loadingText}>Loading listings…</Text>
    </View>
  );
}

function ErrorState({ message, onRetry }) {
  return (
    <View style={styles.centeredState}>
      <Ionicons name="alert-circle-outline" size={36} color={Colors.error} />
      <Text style={styles.errorTitle}>Something went wrong</Text>
      <Text style={styles.errorMessage}>{message}</Text>
      <Pressable onPress={onRetry} style={styles.retryBtn}>
        <Text style={styles.retryBtnText}>Try again</Text>
      </Pressable>
    </View>
  );
}

// ─── Main screen ───────────────────────────────────────────────────────────────

export function ListingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const authUid = useAuthStore(
    (state) => state.firebaseUid ?? state.profile?.uid,
  );
  const listings = useVendorStore((state) => state.listings);
  const setListings = useVendorStore((state) => state.setListings);
  const toggleListingLocal = useVendorStore(
    (state) => state.toggleListingAvailability,
  );

  const [activeFilter, setActiveFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // FAB spring-in on mount
  const fabScale = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(fabScale, {
      toValue: 1,
      friction: 7,
      tension: 80,
      useNativeDriver: true,
    }).start();
  }, [fabScale]);

  // ── Firestore real-time listener ─────────────────────────────────────────────
  useFocusEffect(
    useCallback(() => {
      let unsubscribe = null;
      let mounted = true;

      const subscribe = async () => {
        if (!authUid || !firebaseReady) {
          setLoading(false);
          return;
        }

        try {
          setLoading(true);
          setError('');

          const db = getFirebaseFirestore();
          if (!db) {
            setLoading(false);
            return;
          }

          const q = query(
            collection(db, 'dresses'),
            where('tailorId', '==', authUid),
          );

          // TODO: add orderBy('createdAt', 'desc') once Firestore index is created
          unsubscribe = onSnapshot(
            q,
            (snapshot) => {
              const items = snapshot.docs
                .map((doc) => ({ id: doc.id, ...doc.data() }))
                .sort(
                  (a, b) => toMillis(b.createdAt) - toMillis(a.createdAt),
                );
              if (mounted) {
                setListings(items);
                setLoading(false);
              }
            },
            (err) => {
              console.error('[ListingsScreen] snapshot error', err);
              if (mounted) {
                setError(err.message || 'Failed to load listings.');
                setLoading(false);
              }
            },
          );
        } catch (err) {
          console.error('[ListingsScreen] subscribe error', err);
          if (mounted) {
            setError(
              err instanceof Error ? err.message : 'Failed to load listings.',
            );
            setLoading(false);
          }
        }
      };

      void subscribe();

      return () => {
        mounted = false;
        unsubscribe?.();
      };
    }, [authUid, setListings]),
  );

  // ── Filtered data ─────────────────────────────────────────────────────────────
  const filteredListings = useMemo(() => {
    return listings.filter((item) => {
      if (activeFilter === 'All') return true;
      if (activeFilter === 'Available') return Boolean(item.isAvailable);
      if (activeFilter === 'Out of stock') return !item.isAvailable;
      return (
        String(item.category ?? '').toLowerCase() ===
        activeFilter.toLowerCase()
      );
    });
  }, [activeFilter, listings]);

  // ── Handlers ──────────────────────────────────────────────────────────────────
  const handleToggle = useCallback(
    async (dressId, nextValue) => {
      // Optimistic local update first for snappy UI
      toggleListingLocal(dressId);
      try {
        await toggleVendorListingAvailability(dressId, nextValue);
      } catch (err) {
        // Revert optimistic update on failure
        toggleListingLocal(dressId);
        console.error('[ListingsScreen] toggle error', err);
        Alert.alert(
          'Update failed',
          err instanceof Error ? err.message : 'Please try again.',
        );
      }
    },
    [toggleListingLocal],
  );

  const handleEdit = useCallback(
    (listing) => {
      router.push({
        pathname: '/tailor-add-listing',
        params: { dressId: listing.id },
      });
    },
    [router],
  );

  const handleDelete = useCallback((listing) => {
    Alert.alert(
      'Delete listing?',
      `"${listing.title || 'This dress'}" will be removed from the customer feed and cannot be recovered.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteListing(listing.id, listing.photos ?? []);
              // Firestore snapshot listener will auto-update the list
            } catch (err) {
              console.error('[ListingsScreen] delete error', err);
              Alert.alert(
                'Delete failed',
                err instanceof Error ? err.message : 'Please try again.',
              );
            }
          },
        },
      ],
    );
  }, []);

  const handleAddListing = useCallback(() => {
    router.push('/tailor-add-listing');
  }, [router]);

  const handleRetry = useCallback(() => {
    setError('');
    setLoading(true);
  }, []);

  // ── Render item ───────────────────────────────────────────────────────────────
  const renderItem = useCallback(
    ({ item }) => (
      <View style={styles.cardWrapper}>
        <ListingCard
          listing={{ ...item, price: formatGHS(item.price ?? 0) }}
          onToggle={handleToggle}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />
      </View>
    ),
    [handleToggle, handleEdit, handleDelete],
  );

  const keyExtractor = useCallback((item) => item.id, []);

  // ── List empty component ──────────────────────────────────────────────────────
  const ListEmpty = useMemo(() => {
    if (loading) return <LoadingState />;
    if (error) return <ErrorState message={error} onRetry={handleRetry} />;
    return <EmptyState onAdd={handleAddListing} />;
  }, [loading, error, handleRetry, handleAddListing]);

  // ── Render ────────────────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.scaffold} edges={['left', 'right']}>

      {/* ── Header ── */}
      <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <View style={styles.headerRow}>
          <Text style={styles.headerTitle}>My listings</Text>
          <Text style={styles.headerSubtitle}>
            {listings.length} {listings.length === 1 ? 'listing' : 'total'}
          </Text>
        </View>
      </View>

      {/* ── Filter rail ── */}
      <View style={styles.filterBarShell}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRail}
        >
          {FILTERS.map((f) => (
            <FilterChip
              key={f}
              label={f}
              active={activeFilter === f}
              onPress={() => setActiveFilter(f)}
            />
          ))}
        </ScrollView>
      </View>

      {/* ── Results count ── */}
      {!loading && !error && (
        <Text style={styles.resultsCount}>
          {filteredListings.length}{' '}
          {filteredListings.length === 1 ? 'listing' : 'listings'}
          {activeFilter !== 'All' ? ` · ${activeFilter}` : ''}
        </Text>
      )}

      {/* ── Grid ── */}
      <FlatList
        data={loading || error ? [] : filteredListings}
        numColumns={2}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.gridContent,
          { paddingBottom: 100 + insets.bottom },
        ]}
        columnWrapperStyle={styles.gridRow}
        ListEmptyComponent={ListEmpty}
        // Performance
        removeClippedSubviews
        maxToRenderPerBatch={10}
        windowSize={5}
        initialNumToRender={6}
      />

      {/* ── FAB ── */}
      <Animated.View
        style={[
          styles.fab,
          {
            bottom: 24 + insets.bottom,
            transform: [{ scale: fabScale }],
          },
        ]}
        pointerEvents="box-none"
      >
        <Pressable
          onPress={handleAddListing}
          style={styles.fabInner}
          accessibilityRole="button"
          accessibilityLabel="Add new listing"
        >
          <Ionicons name="add-outline" size={28} color={Colors.white} />
        </Pressable>
      </Animated.View>

    </SafeAreaView>
  );
}

// ─── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({

  scaffold: {
    flex: 1,
    backgroundColor: Colors.cream,
  },

  // ── Header
  header: {
    backgroundColor: Colors.heroDark,
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  headerTitle: {
    fontFamily: Typography.display,
    fontSize: 20,
    color: Colors.white,
  },
  headerSubtitle: {
    fontFamily: Typography.body,
    fontSize: 12,
    color: 'rgba(255,255,255,0.55)',
  },

  // ── Filter rail
  filterBarShell: {
    backgroundColor: Colors.cream,
    paddingVertical: 10,
    borderBottomWidth: 0.5,
    borderBottomColor: Colors.goldBorder,
  },
  filterRail: {
    paddingHorizontal: 16,
    // Use marginRight on each chip instead of gap — better ScrollView compat
  },
  filterChip: {
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderWidth: 1,
    marginRight: 8,       // spacing between chips
  },
  filterChipActive: {
    backgroundColor: Colors.gold,
    borderColor: Colors.gold,
  },
  filterChipInactive: {
    backgroundColor: Colors.white,
    borderColor: Colors.goldBorder,
  },
  filterChipText: {
    fontSize: 12,
  },
  filterChipTextActive: {
    fontFamily: Typography.bodyMedium,
    color: Colors.white,
  },
  filterChipTextInactive: {
    fontFamily: Typography.body,
    color: Colors.inkSoft,
  },

  // ── Results count
  resultsCount: {
    fontFamily: Typography.body,
    fontSize: 11,
    color: Colors.muted,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 4,
  },

  // ── Grid
  gridContent: {
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  gridRow: {
    justifyContent: 'space-between',  // space between 2 columns
    marginBottom: 10,
  },
  // Each card wrapper takes exactly half the row width minus gap
  cardWrapper: {
    width: '48.5%',
  },

  // ── Empty / loading / error states
  centeredState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
    paddingHorizontal: 32,
    gap: 10,
  },
  loadingText: {
    fontFamily: Typography.body,
    fontSize: 13,
    color: Colors.muted,
    marginTop: 8,
  },
  errorTitle: {
    fontFamily: Typography.display,
    fontSize: 16,
    color: Colors.ink,
    marginTop: 8,
  },
  errorMessage: {
    fontFamily: Typography.body,
    fontSize: 12,
    color: Colors.muted,
    textAlign: 'center',
    lineHeight: 18,
  },
  retryBtn: {
    marginTop: 12,
    backgroundColor: Colors.gold,
    borderRadius: 10,
    paddingHorizontal: 24,
    paddingVertical: 10,
  },
  retryBtnText: {
    fontFamily: Typography.bodyMedium,
    fontSize: 13,
    color: Colors.white,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
    paddingHorizontal: 32,
  },
  emptyIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.creamDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontFamily: Typography.display,
    fontSize: 16,
    color: Colors.ink,
    marginTop: 14,
  },
  emptySubtitle: {
    fontFamily: Typography.body,
    fontSize: 13,
    color: Colors.muted,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 6,
  },
  emptyBtn: {
    marginTop: 16,
    backgroundColor: Colors.gold,
    borderRadius: 12,
    height: 52,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyBtnText: {
    fontFamily: Typography.bodyMedium,
    fontSize: 15,
    color: Colors.white,
  },

  // ── FAB
  fab: {
    position: 'absolute',
    right: 20,
    shadowColor: Colors.ink,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
  },
  fabInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },

});

export default ListingsScreen;
