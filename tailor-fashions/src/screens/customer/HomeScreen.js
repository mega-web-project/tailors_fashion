import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DressCard } from '@/src/components/customer/DressCard';
import { VendorCard } from '@/src/components/customer/TailorCard';
import { SectionLabel } from '@/src/components/shared/SectionLabel';
import { STYLE_CATEGORIES, isAllStyles } from '@/src/constants/styleCategories';
import { getOnboardingResumeStep } from '@/src/lib/onboarding';
import { listenToChatConversations } from '@/src/services/chat.service';
import { useCustomerStore } from '@/src/store/customerStore';
import { useAuthStore } from '@/src/stores/auth-store';
import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';

export function HomeScreen() {
  const router = useRouter();
  const selectedCategory = useCustomerStore((state) => state.selectedCategory);
  const setSelectedCategory = useCustomerStore((state) => state.setSelectedCategory);
  const dresses = useCustomerStore((state) => state.dresses);
  const tailors = useCustomerStore((state) => state.featuredTailors);
  const wishlist = useCustomerStore((state) => state.wishlist);
  const toggleWishlist = useCustomerStore((state) => state.toggleWishlist);
  const customerName = useCustomerStore((state) => state.customerName);
  const isHydrated = useCustomerStore((state) => state.isHydrated);
  const profile = useAuthStore((state) => state.profile);
  const authUid = useAuthStore((state) => state.firebaseUid ?? state.profile?.uid);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const onboardingIncomplete = Boolean(profile && !profile.profileComplete);

  const styleFilter = (item) => matchesStyleCategory(item, selectedCategory);
  const trendingDresses = dresses.filter((dress) => dress.isAvailable && styleFilter(dress)).slice(0, 6);
  const newArrivals = [...dresses]
    .filter((dress) => dress.isAvailable && styleFilter(dress))
    .sort((left, right) => new Date(right.createdAt) - new Date(left.createdAt))
    .slice(0, 6);
  const personalized = isAllStyles(selectedCategory)
    ? dresses.slice(0, 6)
    : dresses.filter((dress) => styleFilter(dress)).slice(0, 6);
  const personalizedFeed = personalized.length > 0 ? personalized : dresses.slice(0, 6);
  const filteredTailors = isAllStyles(selectedCategory)
    ? tailors
    : tailors.filter((tailor) => matchesTailorStyle(tailor, selectedCategory));
  const tailorFeed = filteredTailors.length > 0 ? filteredTailors : tailors;

  useEffect(() => {
    if (!authUid) {
      setUnreadMessages(0);
      return undefined;
    }

    const unsub = listenToChatConversations(authUid, (items) => {
      const unread = items.reduce((count, item) => count + (item.unreadCountCustomer ?? 0), 0);
      setUnreadMessages(unread);
    });

    return () => unsub?.();
  }, [authUid]);

  return (
    <SafeAreaView style={styles.scaffold}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View style={styles.greetingRow}>
            <View>
              <Text style={styles.greetingText}>Good morning,</Text>
              <Text style={styles.nameText}>{customerName}</Text>
            </View>
            <View style={styles.headerActions}>
              <Pressable onPress={() => router.push('/messages')} style={styles.iconButton}>
                <Ionicons name="chatbubble-ellipses-outline" size={20} color={Colors.white} />
                {unreadMessages > 0 ? (
                  <View style={styles.countBadge}>
                    <Text style={styles.countBadgeText}>{unreadMessages > 9 ? '9+' : unreadMessages}</Text>
                  </View>
                ) : null}
              </Pressable>
              <Pressable onPress={() => router.push('/notifications')} style={styles.iconButton}>
                <Ionicons name="notifications-outline" size={22} color={Colors.white} />
                <View style={styles.badge} />
              </Pressable>
            </View>
          </View>

          <Pressable onPress={() => router.push('/search')} style={styles.searchBar}>
            <Ionicons name="search" size={16} color="rgba(255,255,255,0.5)" />
            <Text style={styles.searchText}>Search dresses, vendors, styles…</Text>
          </Pressable>
        </View>

        {!isHydrated ? (
          <View style={styles.loadingWrap}>
            <Text style={styles.loadingText}>Loading your fashion feed...</Text>
          </View>
        ) : null}

        {onboardingIncomplete ? (
          <View style={styles.setupBanner}>
            <View style={styles.setupCopy}>
              <Text style={styles.setupTitle}>Finish your profile</Text>
              <Text style={styles.setupText}>
                Your account is ready. Continue the remaining setup anytime from here or from your profile page.
              </Text>
            </View>
            <Pressable
              onPress={() =>
                router.push({
                  pathname: '/customer',
                  params: { step: String(getOnboardingResumeStep(profile)) },
                })
              }
              style={styles.setupButton}>
              <Text style={styles.setupButtonText}>Continue setup</Text>
            </Pressable>
          </View>
        ) : null}

        <SectionLabel text="Shop by style" />
        <FlatList
          data={STYLE_CATEGORIES}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item) => item}
          contentContainerStyle={styles.chipRail}
          renderItem={({ item }) => (
            <StyleChip
              label={item}
              selected={selectedCategory === item}
              onPress={() => {
                setSelectedCategory(item);
                router.push({ pathname: '/search', params: { category: item } });
              }}
            />
          )}
        />

        <SectionLabel text="Trending now" actionLabel="See all" onAction={() => router.push('/search')} />
        <FlatList
          data={trendingDresses}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.rail}
          renderItem={({ item }) => (
            <DressCard
              dress={item}
              isWishlisted={wishlist.includes(item.id)}
              onWishlist={() => toggleWishlist(item.id)}
              onPress={() => router.push(`/dress/${item.id}`)}
            />
          )}
        />

        <SectionLabel text="Featured vendors" actionLabel="See all" onAction={() => router.push('/search')} />
        <FlatList
          data={tailorFeed}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.tailorRail}
          renderItem={({ item }) => (
            <VendorCard tailor={item} onPress={() => router.push(`/tailor/${item.id}`)} />
          )}
        />

        <SectionLabel text="New arrivals" />
        <FlatList
          data={newArrivals}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.rail}
          renderItem={({ item }) => (
            <DressCard
              dress={item}
              isWishlisted={wishlist.includes(item.id)}
              onWishlist={() => toggleWishlist(item.id)}
              onPress={() => router.push(`/dress/${item.id}`)}
            />
          )}
        />

        <SectionLabel text="Based on your style" />
        <FlatList
          data={personalizedFeed}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.rail}
          renderItem={({ item }) => (
            <DressCard
              dress={item}
              isWishlisted={wishlist.includes(item.id)}
              onWishlist={() => toggleWishlist(item.id)}
              onPress={() => router.push(`/dress/${item.id}`)}
            />
          )}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

function StyleChip({ label, selected, onPress }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, selected ? styles.chipActive : styles.chipInactive]}>
      <Text style={[styles.chipText, selected ? styles.chipTextActive : styles.chipTextInactive]}>
        {label}
      </Text>
    </Pressable>
  );
}

function matchesStyleCategory(item, category) {
  if (isAllStyles(category)) {
    return true;
  }

  const normalizedCategory = normalizeStyleCategory(category);

  if (item.category === normalizedCategory || item.category === category) {
    return true;
  }

  if (category === 'Kente') {
    const fabric = `${item.fabricType ?? ''} ${item.title ?? ''} ${item.description ?? ''}`.toLowerCase();
    return fabric.includes('kente');
  }

  return false;
}

function matchesTailorStyle(tailor, category) {
  if (isAllStyles(category)) {
    return true;
  }

  const normalizedCategory = normalizeStyleCategory(category);
  const specialties = (tailor.specialties ?? []).join(' ').toLowerCase();

  if (specialties.includes(category.toLowerCase()) || specialties.includes(normalizedCategory.toLowerCase())) {
    return true;
  }

  if (category === 'Kente') {
    return specialties.includes('traditional');
  }

  return false;
}

function normalizeStyleCategory(category) {
  if (category === 'Kente') {
    return 'Traditional';
  }

  return category;
}

const styles = StyleSheet.create({
  scaffold: {
    flex: 1,
    backgroundColor: Colors.cream,
  },
  content: {
    paddingBottom: 24,
  },
  header: {
    backgroundColor: Colors.heroDark,
    borderBottomRightRadius: 28,
    paddingTop: 52,
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  greetingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  greetingText: {
    color: 'rgba(255,255,255,0.55)',
    fontFamily: Typography.body,
    fontSize: 12,
  },
  nameText: {
    color: Colors.white,
    fontFamily: Typography.display,
    fontSize: 18,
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
    top: 2,
    right: 2,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.gold,
  },
  countBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  countBadgeText: {
    color: Colors.white,
    fontSize: 10,
    fontWeight: '700',
  },
  searchBar: {
    marginTop: 14,
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  searchText: {
    color: 'rgba(255,255,255,0.4)',
    fontFamily: Typography.body,
    fontSize: 13,
  },
  loadingWrap: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  loadingText: {
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 12,
  },
  setupBanner: {
    marginHorizontal: 16,
    marginTop: 14,
    marginBottom: 6,
    backgroundColor: Colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
    padding: 14,
    gap: 12,
  },
  setupCopy: {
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
  setupButton: {
    alignSelf: 'flex-start',
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: Colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  setupButtonText: {
    color: Colors.white,
    fontFamily: Typography.bodyMedium,
    fontSize: 12,
  },
  chipRail: {
    paddingHorizontal: 16,
  },
  chip: {
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginRight: 8,
    borderWidth: 1,
  },
  chipActive: {
    backgroundColor: Colors.gold,
    borderColor: Colors.gold,
  },
  chipInactive: {
    backgroundColor: Colors.white,
    borderColor: Colors.goldBorder,
  },
  chipText: {
    fontSize: 12,
  },
  chipTextActive: {
    color: Colors.white,
    fontFamily: Typography.bodyMedium,
  },
  chipTextInactive: {
    color: Colors.inkSoft,
    fontFamily: Typography.body,
  },
  rail: {
    paddingHorizontal: 16,
    paddingRight: 4,
  },
  tailorRail: {
    paddingHorizontal: 16,
    paddingRight: 6,
  },
});

export default HomeScreen;
