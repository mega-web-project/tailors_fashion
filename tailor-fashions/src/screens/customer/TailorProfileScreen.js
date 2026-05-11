import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';
import { DressCard } from '@/src/components/customer/DressCard';
import { ReviewCard } from '@/src/components/customer/ReviewCard';
import { Button } from '@/src/components/ui/button';
import { useCustomerStore } from '@/src/store/customerStore';

export function TailorProfileScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const tailor = useCustomerStore((state) => state.getTailorById(params.tailorId)) || useCustomerStore((state) => state.featuredTailors[0]);
  const dresses = useCustomerStore((state) => state.dresses);
  const reviews = useCustomerStore((state) => state.reviews);
  const refreshFeed = useCustomerStore((state) => state.refreshFeed);
  const [activeTab, setActiveTab] = useState('Portfolio');

  useFocusEffect(() => {
    refreshFeed();
    return undefined;
  });

  const listings = dresses.filter((dress) => dress.tailorId === tailor.id);

  return (
    <SafeAreaView style={styles.scaffold}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="chevron-back" size={18} color={Colors.white} />
          </Pressable>

          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {tailor.shopName
                .split(' ')
                .map((word) => word[0])
                .slice(0, 2)
                .join('')
                .toUpperCase()}
            </Text>
          </View>
          <Text style={styles.shopName}>{tailor.shopName}</Text>
          <Text style={styles.location}>{tailor.location}</Text>

          <View style={styles.statsRow}>
            <Stat value={tailor.rating.toFixed(1)} label="Rating" star />
            <Stat value={tailor.reviewCount} label="Reviews" />
            <Stat value={`${tailor.experienceYears} yrs`} label="Experience" />
          </View>

          {tailor.isVerified ? (
            <View style={styles.verifiedPill}>
              <Text style={styles.verifiedText}>✓ Verified tailor</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.tabRow}>
          {['Portfolio', 'Listings', 'Reviews'].map((item) => (
            <Pressable key={item} onPress={() => setActiveTab(item)} style={styles.tabCell}>
              <Text style={[styles.tabText, activeTab === item ? styles.tabTextActive : styles.tabTextInactive]}>
                {item}
              </Text>
              <View style={[styles.tabUnderline, activeTab === item ? styles.tabUnderlineActive : styles.tabUnderlineHidden]} />
            </Pressable>
          ))}
        </View>

        {activeTab === 'Portfolio' ? (
          <FlatList
            data={tailor.portfolioImages}
            numColumns={3}
            keyExtractor={(item, index) => `${item}-${index}`}
            scrollEnabled={false}
            columnWrapperStyle={styles.portfolioRow}
            contentContainerStyle={styles.portfolioGrid}
            renderItem={({ item }) => (
              <Pressable style={styles.portfolioCell}>
                <Image source={{ uri: item }} style={styles.portfolioImage} contentFit="cover" />
              </Pressable>
            )}
          />
        ) : null}

        {activeTab === 'Listings' ? (
          <View style={styles.listingsWrap}>
            {listings.map((item) => (
              <DressCard
                key={item.id}
                dress={item}
                layout="grid"
                onPress={() => router.push(`/dress/${item.id}`)}
                onWishlist={() => {}}
              />
            ))}
          </View>
        ) : null}

        {activeTab === 'Reviews' ? (
          <View style={styles.reviewsWrap}>
            {reviews.map((review) => (
              <ReviewCard key={review.reviewerName} review={review} />
            ))}
          </View>
        ) : null}
      </ScrollView>

      <View style={styles.stickyCta}>
        <Button
          label="Book this tailor for a custom style"
          onPress={() => router.push(`/order-flow?tailorId=${tailor.id}&custom=1`)}
        />
      </View>
    </SafeAreaView>
  );
}

function Stat({ value, label, star = false }) {
  return (
    <View style={styles.statItem}>
      <View style={styles.statValueRow}>
        <Text style={styles.statValue}>{value}</Text>
        {star ? <Ionicons name="star" size={12} color={Colors.white} /> : null}
      </View>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scaffold: {
    flex: 1,
    backgroundColor: Colors.cream,
  },
  content: {
    paddingBottom: 110,
  },
  hero: {
    backgroundColor: Colors.heroDark,
    paddingTop: 16,
    paddingBottom: 24,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  backButton: {
    position: 'absolute',
    top: 16,
    left: 16,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.goldPale,
    borderWidth: 2,
    borderColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  avatarText: {
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
    fontSize: 24,
  },
  shopName: {
    marginTop: 10,
    color: Colors.white,
    fontFamily: Typography.display,
    fontSize: 20,
    textAlign: 'center',
  },
  location: {
    marginTop: 3,
    color: 'rgba(255,255,255,0.55)',
    fontFamily: Typography.body,
    fontSize: 12,
    textAlign: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 28,
    marginTop: 14,
  },
  statItem: {
    alignItems: 'center',
  },
  statValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statValue: {
    color: Colors.white,
    fontFamily: Typography.bodyMedium,
    fontSize: 16,
  },
  statLabel: {
    color: 'rgba(255,255,255,0.55)',
    fontFamily: Typography.body,
    fontSize: 10,
    marginTop: 2,
  },
  verifiedPill: {
    marginTop: 10,
    backgroundColor: 'rgba(42,148,121,0.2)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  verifiedText: {
    color: Colors.tealLight,
    fontFamily: Typography.bodyMedium,
    fontSize: 11,
  },
  tabRow: {
    backgroundColor: Colors.white,
    flexDirection: 'row',
    borderBottomWidth: 0.5,
    borderBottomColor: Colors.goldBorder,
  },
  tabCell: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 14,
    paddingBottom: 10,
  },
  tabText: {
    fontSize: 13,
  },
  tabTextActive: {
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
  },
  tabTextInactive: {
    color: Colors.muted,
    fontFamily: Typography.body,
  },
  tabUnderline: {
    marginTop: 8,
    height: 2,
    width: '100%',
    borderRadius: 1,
  },
  tabUnderlineActive: {
    backgroundColor: Colors.gold,
  },
  tabUnderlineHidden: {
    backgroundColor: 'transparent',
  },
  portfolioGrid: {
    paddingTop: 2,
  },
  portfolioRow: {
    gap: 2,
  },
  portfolioCell: {
    flex: 1,
    aspectRatio: 1,
    backgroundColor: Colors.creamDark,
    marginBottom: 2,
  },
  portfolioImage: {
    width: '100%',
    height: '100%',
    backgroundColor: Colors.creamDark,
  },
  listingsWrap: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  reviewsWrap: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  stickyCta: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Colors.cream,
    borderTopWidth: 0.5,
    borderTopColor: Colors.goldBorder,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
  },
});

export default TailorProfileScreen;
