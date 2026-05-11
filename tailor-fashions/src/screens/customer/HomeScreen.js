import { useCallback } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';
import { DressCard } from '@/src/components/customer/DressCard';
import { TailorCard } from '@/src/components/customer/TailorCard';
import { SectionLabel } from '@/src/components/shared/SectionLabel';
import { STYLE_CATEGORIES, isAllStyles } from '@/src/constants/styleCategories';
import { useCustomerStore } from '@/src/store/customerStore';

export function HomeScreen() {
  const router = useRouter();
  const selectedCategory = useCustomerStore((state) => state.selectedCategory);
  const setSelectedCategory = useCustomerStore((state) => state.setSelectedCategory);
  const dresses = useCustomerStore((state) => state.dresses);
  const tailors = useCustomerStore((state) => state.featuredTailors);
  const wishlist = useCustomerStore((state) => state.wishlist);
  const toggleWishlist = useCustomerStore((state) => state.toggleWishlist);
  const refreshFeed = useCustomerStore((state) => state.refreshFeed);
  const customerName = useCustomerStore((state) => state.customerName);

  useFocusEffect(
    useCallback(() => {
      refreshFeed();
      return undefined;
    }, [refreshFeed]),
  );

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

  return (
    <SafeAreaView style={styles.scaffold}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View style={styles.greetingRow}>
            <View>
              <Text style={styles.greetingText}>Good morning,</Text>
              <Text style={styles.nameText}>{customerName}</Text>
            </View>
            <View style={styles.bellWrap}>
              <Ionicons name="notifications-outline" size={22} color={Colors.white} />
              <View style={styles.badge} />
            </View>
          </View>

          <Pressable onPress={() => router.push('/search')} style={styles.searchBar}>
            <Ionicons name="search" size={16} color="rgba(255,255,255,0.5)" />
            <Text style={styles.searchText}>Search dresses, tailors, styles…</Text>
          </Pressable>
        </View>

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

        <SectionLabel text="Featured tailors" actionLabel="See all" onAction={() => router.push('/search')} />
        <FlatList
          data={tailorFeed}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.tailorRail}
          renderItem={({ item }) => (
            <TailorCard tailor={item} onPress={() => router.push(`/tailor/${item.id}`)} />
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
  bellWrap: {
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
