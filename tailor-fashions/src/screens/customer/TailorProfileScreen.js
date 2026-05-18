import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';
import { DressCard } from '@/src/components/customer/DressCard';
import { ReviewCard } from '@/src/components/customer/ReviewCard';
import { Button } from '@/src/components/ui/button';
import { useCustomerStore } from '@/src/store/customerStore';
import { getTailorChatConversationId } from '@/src/services/chat.service';

export function TailorProfileScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const tailorId = Array.isArray(params.tailorId) ? params.tailorId[0] : params.tailorId;
  const featuredTailors = useCustomerStore((state) => state.featuredTailors);
  const tailorFromStore = useCustomerStore((state) => state.getTailorById(tailorId));
  const fallbackTailor = featuredTailors[0];
  const tailor = tailorFromStore || fallbackTailor || {
    id: tailorId || 'tailor',
    shopName: 'Vendor shop',
    specialties: [],
    rating: 0,
    reviewCount: 0,
    isVerified: false,
    avatarImage: null,
    coverImage: null,
    portfolioImages: [],
    location: '',
    experienceYears: 0,
  };
  const dresses = useCustomerStore((state) => (Array.isArray(state.dresses) ? state.dresses : []));
  const reviews = useCustomerStore((state) => (Array.isArray(state.reviews) ? state.reviews : []));

  const listings = dresses.filter((dress) => dress.tailorId === tailor.id);
  const portfolio = Array.isArray(tailor.portfolioImages) && tailor.portfolioImages.length > 0
    ? tailor.portfolioImages.filter(Boolean)
    : (() => {
        const images = [];
        for (const item of listings) {
          if (!Array.isArray(item.photos)) {
            continue;
          }

          for (const photo of item.photos) {
            if (photo) {
              images.push(photo);
            }

            if (images.length >= 6) {
              return images;
            }
          }
        }

        return images;
      })();
  const displayReviews = reviews.slice(0, 3);
  const heroImage = tailor.coverImage || tailor.avatarImage || null;

  return (
    <SafeAreaView style={styles.scaffold} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <Image source={heroImage ? { uri: heroImage } : undefined} style={styles.heroImage} contentFit="cover" />
          <View style={styles.heroScrim} />

          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="chevron-back" size={18} color={Colors.white} />
          </Pressable>

          <View style={styles.heroBottom}>
            <View style={styles.heroCard}>
              <View style={styles.avatarWrap}>
                <Image
                  source={tailor.avatarImage || heroImage ? { uri: tailor.avatarImage || heroImage } : undefined}
                  style={styles.avatarImage}
                  contentFit="cover"
                />
              </View>

              <View style={styles.heroTextBlock}>
                <View style={styles.nameRow}>
                  <Text style={styles.shopName}>{tailor.shopName}</Text>
                  {tailor.isVerified ? (
                    <View style={styles.verifiedBadge}>
                      <Ionicons name="checkmark" size={10} color={Colors.white} />
                    </View>
                  ) : null}
                </View>
                <Text style={styles.location}>{tailor.location}</Text>
                <Text style={styles.bio} numberOfLines={3}>
                  Premium tailoring, refined finishing, and custom pieces made for weddings, events, and
                  everyday elegance.
                </Text>
              </View>
            </View>

            <View style={styles.statsRow}>
              <Stat value={tailor.rating.toFixed(1)} label="Rating" star />
              <Stat value={tailor.reviewCount} label="Reviews" />
              <Stat value={`${tailor.experienceYears} yrs`} label="Experience" />
            </View>
          </View>
        </View>

        <Section title="Specialties" />
        <View style={styles.section}>
          <View style={styles.chipRow}>
            {(Array.isArray(tailor.specialties) ? tailor.specialties : []).map((item) => (
              <Pill key={item} label={item} />
            ))}
          </View>
        </View>

        <Section title="Portfolio" />
        <FlatList
          data={portfolio}
          numColumns={3}
          keyExtractor={(item, index) => `${item}-${index}`}
          scrollEnabled={false}
          columnWrapperStyle={styles.portfolioRow}
          contentContainerStyle={styles.portfolioGrid}
          renderItem={({ item, index }) => {
            const linkedDress = listings.length > 0 ? listings[index % listings.length] : null;

            return (
              <Pressable
                style={styles.portfolioCell}
                onPress={() => {
                  if (linkedDress) {
                    router.push(`/dress/${linkedDress.id}`);
                  }
                }}>
                <Image source={{ uri: item }} style={styles.portfolioImage} contentFit="cover" />
              </Pressable>
            );
          }}
        />

        <Section title="Listings" actionLabel="See all" onAction={() => router.push('/search')} />
        <View style={styles.section}>
          {listings.length > 0 ? (
            <FlatList
              data={listings}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.listingRail}
              renderItem={({ item }) => (
                <DressCard
                  dress={item}
                  layout="grid"
                  onPress={() => router.push(`/dress/${item.id}`)}
                  onWishlist={() => {}}
                />
              )}
            />
          ) : (
            <Text style={styles.emptyText}>No active listings yet.</Text>
          )}
        </View>

        <Section title="Recent reviews" actionLabel="See all" onAction={() => router.push('/reviews')} />
        <View style={styles.section}>
          <View style={styles.reviewsWrap}>
            {displayReviews.map((review) => (
              <ReviewCard key={`${review.reviewerName}-${review.createdAt}`} review={review} />
            ))}
          </View>
        </View>
      </ScrollView>

      <View style={styles.stickyCta}>
        <Button
          label="Message vendor"
          variant="secondary"
          onPress={() =>
            router.push(
              `/messaging/${getTailorChatConversationId(tailor.id)}?threadType=tailor&tailorId=${tailor.id}`,
            )
          }
          style={styles.stickyCtaButton}
        />
        <Button
          label="Book this vendor"
          onPress={() => router.push(`/order-flow?tailorId=${tailor.id}&custom=1`)}
          style={styles.stickyCtaButton}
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

function Section({ title, actionLabel, onAction }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {actionLabel ? (
        <Pressable onPress={onAction}>
          <Text style={styles.sectionAction}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function Pill({ label }) {
  return (
    <View style={styles.pill}>
      <Text style={styles.pillText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scaffold: {
    flex: 1,
    backgroundColor: Colors.cream,
  },
  content: {
    paddingBottom: 128,
  },
  hero: {
    height: 340,
    backgroundColor: Colors.heroDark,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroScrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(26,18,9,0.42)',
  },
  backButton: {
    position: 'absolute',
    top: 14,
    left: 16,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBottom: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 16,
  },
  heroCard: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  avatarWrap: {
    width: 74,
    height: 74,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: Colors.white,
    backgroundColor: Colors.goldPale,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  heroTextBlock: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  shopName: {
    color: Colors.white,
    fontFamily: Typography.display,
    fontSize: 22,
  },
  verifiedBadge: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.tealLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  location: {
    marginTop: 4,
    color: 'rgba(255,255,255,0.72)',
    fontFamily: Typography.body,
    fontSize: 12,
  },
  bio: {
    marginTop: 10,
    color: 'rgba(255,255,255,0.88)',
    fontFamily: Typography.body,
    fontSize: 13,
    lineHeight: 19,
  },
  statsRow: {
    marginTop: 14,
    flexDirection: 'row',
    gap: 10,
  },
  statItem: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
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
    marginTop: 2,
    color: 'rgba(255,255,255,0.58)',
    fontFamily: Typography.body,
    fontSize: 10,
  },
  sectionHeader: {
    marginTop: 18,
    marginHorizontal: 16,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    color: Colors.ink,
    fontFamily: Typography.display,
    fontSize: 18,
  },
  sectionAction: {
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
    fontSize: 12,
  },
  section: {
    paddingHorizontal: 16,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: Colors.goldPale,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
  },
  pillText: {
    color: Colors.inkSoft,
    fontFamily: Typography.bodyMedium,
    fontSize: 12,
  },
  portfolioGrid: {
    paddingHorizontal: 16,
  },
  portfolioRow: {
    gap: 6,
  },
  portfolioCell: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: Colors.creamDark,
  },
  portfolioImage: {
    width: '100%',
    height: '100%',
  },
  listingRail: {
    paddingRight: 4,
  },
  reviewsWrap: {
    gap: 10,
  },
  emptyText: {
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 13,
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
    flexDirection: 'row',
    gap: 10,
  },
  stickyCtaButton: {
    flex: 1,
  },
});

export default TailorProfileScreen;
