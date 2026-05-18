import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import {
    Animated,
    Dimensions,
    FlatList,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MeasurementProfileCard } from '@/src/components/customer/MeasurementProfileCard';
import { ReviewCard } from '@/src/components/customer/ReviewCard';
import { getTailorChatConversationId } from '@/src/services/chat.service';
import { useCustomerStore } from '@/src/store/customerStore';
import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';

const HERO_WIDTH = Dimensions.get('window').width;

export function DressDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const fallbackDress = useCustomerStore((state) => state.dresses[0]);
  const selectedDress = useCustomerStore((state) => state.getDressById(params.dressId));
  const dress = selectedDress || fallbackDress;
  const tailor = useCustomerStore((state) => state.getTailorById(dress.tailorId));
  const wishlist = useCustomerStore((state) => state.wishlist);
  const toggleWishlist = useCustomerStore((state) => state.toggleWishlist);
  const measurementProfiles = useCustomerStore((state) => state.measurementProfiles);
  const selectedMeasurementProfile = useCustomerStore((state) => state.selectedMeasurementProfile);
  const reviews = useCustomerStore((state) => state.reviews);

  const [selectedSize, setSelectedSize] = useState('M');
  const [activeIndex, setActiveIndex] = useState(0);
  const heroRef = useRef(null);
  const heartScale = useRef(new Animated.Value(1)).current;

  if (!dress || !tailor) {
    return (
      <SafeAreaView style={styles.scaffold} edges={['top']}>
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>Dress not found</Text>
          <ButtonText onPress={() => router.back()} label="Go back" />
        </View>
      </SafeAreaView>
    );
  }

  const images = Array.isArray(dress.photos) ? dress.photos.filter(Boolean) : [];
  const isWishlisted = wishlist.includes(dress.id);
  const activeMeasurementProfile = selectedMeasurementProfile || measurementProfiles[0];
  const showMeasurements = selectedSize === 'My measurements' && activeMeasurementProfile;
  const sizes = [...(dress.sizeOptions || []), 'My measurements'];

  const handleWishlistPress = () => {
    Animated.sequence([
      Animated.spring(heartScale, { toValue: 1.25, useNativeDriver: true, speed: 35 }),
      Animated.spring(heartScale, { toValue: 1, useNativeDriver: true, speed: 35 }),
    ]).start();
    toggleWishlist(dress.id);
  };

  return (
    <SafeAreaView style={styles.scaffold} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.page}>
        <View style={styles.hero}>
          <FlatList
            ref={heroRef}
            data={images}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item, index) => `${item}-${index}`}
            getItemLayout={(_, index) => ({
              length: HERO_WIDTH,
              offset: HERO_WIDTH * index,
              index,
            })}
            onMomentumScrollEnd={(event) => {
              const nextIndex = Math.round(
                event.nativeEvent.contentOffset.x / event.nativeEvent.layoutMeasurement.width,
              );
              setActiveIndex(nextIndex);
            }}
            renderItem={({ item }) => (
              <View style={styles.heroSlide}>
                <Image source={{ uri: item }} style={styles.heroImage} contentFit="cover" />
              </View>
            )}
          />

          <View style={styles.heroNav}>
            <Pressable onPress={() => router.back()} style={styles.iconButton}>
              <Ionicons name="chevron-back" size={18} color={Colors.ink} />
            </Pressable>
            <Pressable onPress={handleWishlistPress} style={styles.iconButton}>
              <Ionicons
                name={isWishlisted ? 'heart' : 'heart-outline'}
                size={18}
                color={isWishlisted ? Colors.gold : Colors.muted}
              />
            </Pressable>
          </View>

          <View style={styles.heroOverlay}>
            <View style={styles.customTag}>
              <Text style={styles.customTagText}>Custom sizing available</Text>
            </View>
            <Text style={styles.heroTitle}>{dress.title}</Text>
            <Text style={styles.heroSub}>by {tailor.shopName}</Text>
          </View>

          {images.length > 1 ? (
            <View style={styles.dots}>
              {images.map((_, index) => (
                <View
                  key={index}
                  style={[styles.dot, index === activeIndex ? styles.dotActive : styles.dotInactive]}
                />
              ))}
            </View>
          ) : null}
        </View>

        {images.length > 1 ? (
          <FlatList
            data={images}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item, index) => `thumb-${item}-${index}`}
            contentContainerStyle={styles.thumbRail}
            renderItem={({ item, index }) => (
              <Pressable
                onPress={() => {
                  setActiveIndex(index);
                  heroRef.current?.scrollToIndex({ index, animated: true });
                }}
                style={[styles.thumb, index === activeIndex ? styles.thumbActive : styles.thumbInactive]}
              >
                <Image source={{ uri: item }} style={styles.thumbImg} contentFit="cover" />
              </Pressable>
            )}
          />
        ) : null}

        <View style={styles.content}>
          <View style={styles.priceRow}>
            <Text style={styles.price}>
              GHS {dress.price.toLocaleString('en-GH', { minimumFractionDigits: 2 })}
            </Text>
            {dress.isCustomAvailable ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>Custom sizing available</Text>
              </View>
            ) : null}
          </View>

          <Pressable style={styles.tailorCard} onPress={() => router.push(`/tailor/${tailor.id}`)}>
            <View style={styles.tailorAvatar}>
              <Text style={styles.tailorInitials}>{getInitials(tailor.shopName)}</Text>
            </View>
            <View style={styles.tailorBody}>
              <Text style={styles.tailorShop}>{tailor.shopName}</Text>
              <View style={styles.starRow}>
                {Array.from({ length: 5 }).map((_, index) => (
                  <Ionicons key={index} name="star" size={11} color={Colors.gold} />
                ))}
                <Text style={styles.reviewCount}>({tailor.reviewCount} reviews)</Text>
              </View>
              {tailor.isVerified ? (
                <View style={styles.verifiedBadge}>
                  <Text style={styles.verifiedText}>Verified vendor</Text>
                </View>
              ) : null}
            </View>
            <Ionicons name="chevron-forward" size={14} color={Colors.muted} />
          </Pressable>

          <Text style={styles.sectionHeading}>About this dress</Text>
          <Text style={styles.description}>{dress.description}</Text>

          <View style={styles.infoRow}>
            <View style={styles.infoTile}>
              <Text style={styles.infoLabel}>Delivery</Text>
              <Text style={styles.infoValue}>{dress.deliveryDays}</Text>
            </View>
            <View style={styles.infoTile}>
              <Text style={styles.infoLabel}>Fabric</Text>
              <Text style={styles.infoValue}>{dress.fabricType}</Text>
            </View>
          </View>

          <Text style={styles.sizeLabel}>SELECT SIZE</Text>
          <View style={styles.sizeWrap}>
            {sizes.map((size) => (
              <SizeBox
                key={size}
                label={size}
                selected={selectedSize === size}
                onPress={() => setSelectedSize(size)}
                wide={size === 'My measurements'}
              />
            ))}
          </View>

          {showMeasurements ? (
            <View style={styles.measurementSummary}>
              <MeasurementProfileCard
                profile={activeMeasurementProfile}
                onPress={() => router.push('/measurements')}
              />
            </View>
          ) : null}

          <View style={styles.customBlock}>
            <Text style={styles.customTitle}>Want a custom style?</Text>
            <Text style={styles.customSubtitle}>
              Describe your design, attach reference images, and the vendor will make it for you.
            </Text>
            <View style={styles.customButtonWrap}>
              <ButtonText
                label="Message vendor"
                onPress={() =>
                  router.push(
                    `/messaging/${getTailorChatConversationId(tailor.id)}?threadType=tailor&tailorId=${tailor.id}`,
                  )
                }
              />
            </View>
            <View style={styles.customButtonWrap}>
              <ButtonText
                label="Request custom style"
                onPress={() => router.push(`/order-flow?dressId=${dress.id}&tailorId=${tailor.id}&custom=1`)}
              />
            </View>
          </View>

          <View style={styles.reviewsHeader}>
            <Text style={styles.sectionHeading}>Reviews</Text>
            <Pressable onPress={() => router.push('/reviews')}>
              <Text style={styles.seeAll}>See all</Text>
            </Pressable>
          </View>
          {reviews.slice(0, 2).map((review) => (
            <ReviewCard key={review.reviewerName} review={review} />
          ))}
        </View>
      </ScrollView>

      <View style={styles.stickyCta}>
        <Pressable
          style={({ pressed }) => [styles.orderBtnWrap, pressed && styles.orderBtnPressed]}
          onPress={() =>
            router.push(`/order-flow?dressId=${dress.id}&tailorId=${tailor.id}&size=${selectedSize}`)
          }
        >
          <View style={styles.orderBtn}>
            <Text style={styles.orderLabel}>Order now</Text>
            <View style={styles.orderIconWrap}>
              <Ionicons name="arrow-forward" size={18} color={Colors.gold} />
            </View>
          </View>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

function getInitials(name) {
  return name
    .split(' ')
    .map((word) => word[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function SizeBox({ label, selected, onPress, wide }) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.sizeBox,
        wide ? styles.sizeBoxWide : null,
        selected ? styles.sizeBoxActive : styles.sizeBoxInactive,
      ]}
    >
      <Text style={[styles.sizeText, selected ? styles.sizeTextActive : styles.sizeTextInactive]}>
        {label}
      </Text>
    </Pressable>
  );
}

function ButtonText({ label, onPress }) {
  return (
    <Pressable onPress={onPress} style={styles.buttonText}>
      <Text style={styles.buttonTextLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scaffold: {
    flex: 1,
    backgroundColor: Colors.cream,
  },
  page: {
    paddingBottom: 140,
  },
  hero: {
    height: 320,
    backgroundColor: Colors.creamDark,
  },
  heroSlide: {
    width: HERO_WIDTH,
    height: 320,
    backgroundColor: Colors.creamDark,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroNav: {
    position: 'absolute',
    top: 14,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(253,250,245,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  heroOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 16,
    paddingBottom: 16,
    paddingTop: 44,
  },
  customTag: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(184,146,42,0.82)',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 8,
  },
  customTagText: {
    fontFamily: Typography.bodyMedium,
    fontSize: 10,
    color: Colors.cream,
    letterSpacing: 0.4,
  },
  heroTitle: {
    fontFamily: Typography.display,
    fontSize: 24,
    fontWeight: '300',
    color: Colors.cream,
    lineHeight: 30,
  },
  heroSub: {
    fontFamily: Typography.body,
    fontSize: 12,
    color: 'rgba(253,250,245,0.7)',
    marginTop: 3,
    fontWeight: '300',
  },
  dots: {
    position: 'absolute',
    bottom: 58,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 5,
  },
  dot: {
    borderRadius: 3,
  },
  dotActive: {
    width: 24,
    height: 3,
    backgroundColor: Colors.goldLight,
  },
  dotInactive: {
    width: 18,
    height: 3,
    backgroundColor: 'rgba(253,250,245,0.4)',
  },
  thumbRail: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 2,
    gap: 8,
  },
  thumb: {
    width: 60,
    height: 60,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1.5,
  },
  thumbActive: {
    borderColor: Colors.gold,
  },
  thumbInactive: {
    borderColor: Colors.goldLight,
  },
  thumbImg: {
    width: '100%',
    height: '100%',
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  price: {
    fontFamily: Typography.display,
    fontSize: 28,
    fontWeight: '300',
    color: Colors.gold,
    letterSpacing: -0.4,
  },
  badge: {
    backgroundColor: Colors.goldLight,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  badgeText: {
    fontFamily: Typography.bodyMedium,
    fontSize: 10,
    fontWeight: '500',
    color: Colors.gold,
  },
  tailorCard: {
    marginTop: 14,
    backgroundColor: Colors.goldPale,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
    padding: 12,
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  tailorAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tailorInitials: {
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
    fontSize: 14,
  },
  tailorBody: {
    flex: 1,
  },
  tailorShop: {
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
    fontSize: 14,
  },
  starRow: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  reviewCount: {
    marginLeft: 4,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 11,
  },
  verifiedBadge: {
    marginTop: 4,
    alignSelf: 'flex-start',
    backgroundColor: Colors.tealLight,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  verifiedText: {
    color: Colors.teal,
    fontFamily: Typography.bodyMedium,
    fontSize: 10,
  },
  sectionHeading: {
    marginTop: 16,
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
    fontSize: 13,
  },
  description: {
    marginTop: 8,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 13,
    lineHeight: 20,
  },
  infoRow: {
    marginTop: 14,
    flexDirection: 'row',
    gap: 10,
  },
  infoTile: {
    flex: 1,
    backgroundColor: Colors.goldPale,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
    borderRadius: 10,
    padding: 10,
  },
  infoLabel: {
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 10,
  },
  infoValue: {
    marginTop: 3,
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
    fontSize: 13,
  },
  sizeLabel: {
    marginTop: 16,
    color: Colors.muted,
    fontFamily: Typography.bodyMedium,
    fontSize: 11,
    letterSpacing: 0.7,
  },
  sizeWrap: {
    marginTop: 8,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sizeBox: {
    minWidth: 44,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 0.5,
    paddingHorizontal: 14,
  },
  sizeBoxWide: {
    minWidth: 0,
  },
  sizeBoxActive: {
    backgroundColor: Colors.gold,
    borderColor: Colors.gold,
  },
  sizeBoxInactive: {
    backgroundColor: Colors.white,
    borderColor: Colors.goldBorder,
  },
  sizeText: {
    fontSize: 12,
  },
  sizeTextActive: {
    color: Colors.white,
    fontFamily: Typography.bodyMedium,
  },
  sizeTextInactive: {
    color: Colors.inkSoft,
    fontFamily: Typography.body,
  },
  measurementSummary: {
    marginTop: 10,
  },
  customBlock: {
    marginTop: 16,
    backgroundColor: Colors.ink,
    borderRadius: 16,
    padding: 18,
  },
  customTitle: {
    fontFamily: Typography.display,
    fontSize: 20,
    fontWeight: '300',
    color: Colors.cream,
    letterSpacing: 0.2,
  },
  customSubtitle: {
    marginTop: 6,
    color: 'rgba(253,250,245,0.6)',
    fontFamily: Typography.body,
    fontSize: 12,
    lineHeight: 19,
    fontWeight: '300',
  },
  customButtonWrap: {
    marginTop: 10,
  },
  buttonText: {
    minHeight: 48,
    borderRadius: 10,
    borderWidth: 0.5,
    borderColor: 'rgba(253,250,245,0.28)',
    backgroundColor: 'rgba(253,250,245,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  buttonTextLabel: {
    color: Colors.cream,
    fontFamily: Typography.bodyMedium,
    fontSize: 12,
  },
  reviewsHeader: {
    marginTop: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  seeAll: {
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
    fontSize: 12,
  },
  stickyCta: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Colors.cream,
    borderTopWidth: 1,
    borderTopColor: Colors.goldBorder,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 18,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: -3 },
    elevation: 6,
  },
  orderBtnWrap: {
    flex: 1,
    minHeight: 56,
    borderRadius: 18,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  orderBtnPressed: {
    opacity: 0.94,
    transform: [{ scale: 0.995 }],
  },
  orderBtn: {
    flex: 1,
    height: '100%',
    borderRadius: 18,
    backgroundColor: Colors.gold,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  orderIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orderLabel: {
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  emptyTitle: {
    color: Colors.ink,
    fontFamily: Typography.display,
    fontSize: 18,
    marginBottom: 12,
  },
});

export default DressDetailScreen;
