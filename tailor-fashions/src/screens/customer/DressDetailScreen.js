import { useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';
import { MeasurementProfileCard } from '@/src/components/customer/MeasurementProfileCard';
import { ReviewCard } from '@/src/components/customer/ReviewCard';
import { Button } from '@/src/components/ui/button';
import { useCustomerStore } from '@/src/store/customerStore';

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
  const setSelectedProfile = useCustomerStore((state) => state.setSelectedProfile);
  const reviews = useCustomerStore((state) => state.reviews);
  const [selectedSize, setSelectedSize] = useState('M');
  const [activeIndex, setActiveIndex] = useState(0);
  const heroListRef = useRef(null);

  useFocusEffect(() => {
    setSelectedProfile(measurementProfiles[0]);
    return undefined;
  });

  const images = Array.isArray(dress.photos) && dress.photos.length > 0 ? dress.photos : [];
  const isWishlisted = wishlist.includes(dress.id);

  const selectedProfile = selectedSize === 'My measurements' ? selectedMeasurementProfile : null;

  const orderAmount = dress.price;

  return (
    <SafeAreaView style={styles.scaffold}>
      <View style={styles.flex}>
        <View style={styles.hero}>
          <FlatList
            ref={heroListRef}
            data={images}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item, index) => `${item}-${index}`}
            extraData={activeIndex}
            initialScrollIndex={0}
            getItemLayout={(_, index) => ({
              length: styles.heroSlide.width,
              offset: styles.heroSlide.width * index,
              index,
            })}
            onMomentumScrollEnd={(event) => {
              const nextIndex = Math.round(event.nativeEvent.contentOffset.x / event.nativeEvent.layoutMeasurement.width);
              setActiveIndex(nextIndex);
            }}
            renderItem={({ item }) => (
              <View style={styles.heroSlide}>
                <Image source={{ uri: item }} style={styles.heroImage} contentFit="cover" />
              </View>
            )}
          />

          <View style={styles.heroOverlay}>
            <Pressable onPress={() => router.back()} style={styles.iconButton}>
              <Ionicons name="chevron-back" size={18} color={Colors.ink} />
            </Pressable>
            <Pressable
              onPress={() => toggleWishlist(dress.id)}
              style={styles.iconButton}
            >
              <Ionicons
                name={isWishlisted ? 'heart' : 'heart-outline'}
                size={18}
                color={isWishlisted ? Colors.gold : Colors.muted}
              />
            </Pressable>
          </View>

          <View style={styles.dots}>
            {images.map((_, index) => (
              <View
                key={index}
                style={[
                  styles.dot,
                  index === activeIndex ? styles.dotActive : styles.dotInactive,
                ]}
              />
            ))}
          </View>
        </View>

        {images.length > 1 ? (
          <View style={styles.galleryWrap}>
            <View style={styles.galleryHeader}>
              <Text style={styles.sectionHeading}>Gallery</Text>
              <Text style={styles.galleryCount}>{images.length} photos</Text>
            </View>
            <FlatList
              data={images}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item, index) => `thumb-${item}-${index}`}
              contentContainerStyle={styles.galleryRail}
              renderItem={({ item, index }) => (
                <Pressable
                  onPress={() => {
                    setActiveIndex(index);
                    heroListRef.current?.scrollToIndex({ index, animated: true });
                  }}
                  style={[
                    styles.thumbnailFrame,
                    index === activeIndex ? styles.thumbnailFrameActive : styles.thumbnailFrameInactive,
                  ]}>
                  <Image source={{ uri: item }} style={styles.thumbnailImage} contentFit="cover" />
                </Pressable>
              )}
            />
          </View>
        ) : null}

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          <Text style={styles.title}>{dress.title}</Text>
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
              <Text style={styles.tailorInitials}>
                {tailor.shopName
                  .split(' ')
                  .map((word) => word[0])
                  .slice(0, 2)
                  .join('')
                  .toUpperCase()}
              </Text>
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
                  <Text style={styles.verifiedText}>✓ Verified tailor</Text>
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
            {dress.sizeOptions.map((size) => (
              <SizeBox key={size} label={size} selected={selectedSize === size} onPress={() => setSelectedSize(size)} />
            ))}
            <SizeBox
              label="My measurements"
              selected={selectedSize === 'My measurements'}
              onPress={() => {
                setSelectedSize('My measurements');
              }}
            />
          </View>

          {selectedProfile ? (
            <View style={styles.measurementSummary}>
              <MeasurementProfileCard profile={selectedProfile} onPress={() => router.push('/measurements')} />
            </View>
          ) : null}

          <View style={styles.customBlock}>
            <Text style={styles.customTitle}>Want a custom style?</Text>
            <Text style={styles.customSubtitle}>
              Describe your design, attach reference images, and the tailor will make it for you.
            </Text>
            <View style={styles.customButtonWrap}>
              <Button label="Message tailor" variant="secondary" onPress={() => router.push('/messages')} />
            </View>
            <View style={styles.customButtonWrap}>
              <Button label="Request custom style →" variant="secondary" onPress={() => router.push(`/order-flow?dressId=${dress.id}&tailorId=${tailor.id}&custom=1`)} />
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
        </ScrollView>
      </View>

      <View style={styles.stickyCta}>
        <Button
          label={`Order now — GHS ${orderAmount.toLocaleString('en-GH', { minimumFractionDigits: 2 })}`}
          onPress={() =>
            router.push(
              `/order-flow?dressId=${dress.id}&tailorId=${tailor.id}&size=${selectedSize}`,
            )
          }
        />
      </View>
    </SafeAreaView>
  );
}

function SizeBox({ label, selected, onPress }) {
  return (
    <Pressable onPress={onPress} style={[styles.sizeBox, selected ? styles.sizeBoxActive : styles.sizeBoxInactive]}>
      <Text style={[styles.sizeText, selected ? styles.sizeTextActive : styles.sizeTextInactive]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scaffold: {
    flex: 1,
    backgroundColor: Colors.cream,
  },
  flex: {
    flex: 1,
  },
  hero: {
    height: 300,
    backgroundColor: Colors.creamDark,
  },
  heroSlide: {
    width: 360,
    height: 300,
    backgroundColor: Colors.creamDark,
  },
  heroImage: {
    width: '100%',
    height: '100%',
    backgroundColor: Colors.creamDark,
  },
  heroOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  dots: {
    position: 'absolute',
    bottom: 12,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 4,
  },
  dot: {
    borderRadius: 3,
  },
  dotActive: {
    width: 6,
    height: 6,
    backgroundColor: Colors.gold,
  },
  dotInactive: {
    width: 4,
    height: 4,
    backgroundColor: Colors.creamDark,
  },
  galleryWrap: {
    marginTop: 14,
  },
  galleryHeader: {
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  galleryCount: {
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 11,
  },
  galleryRail: {
    paddingHorizontal: 16,
    paddingTop: 10,
    gap: 10,
  },
  thumbnailFrame: {
    width: 72,
    height: 72,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1.5,
  },
  thumbnailFrameActive: {
    borderColor: Colors.gold,
  },
  thumbnailFrameInactive: {
    borderColor: Colors.goldBorder,
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 120,
  },
  title: {
    marginTop: 14,
    color: Colors.ink,
    fontFamily: Typography.display,
    fontSize: 20,
  },
  priceRow: {
    marginTop: 8,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  price: {
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
    fontSize: 22,
  },
  badge: {
    backgroundColor: Colors.goldPale,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeText: {
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
    fontSize: 10,
  },
  tailorCard: {
    marginTop: 12,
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
    color: Colors.white,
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
    width: 40,
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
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
    marginTop: 8,
  },
  customBlock: {
    marginTop: 16,
  },
  customTitle: {
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
    fontSize: 13,
  },
  customSubtitle: {
    marginTop: 6,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 12,
  },
  customButtonWrap: {
    marginTop: 10,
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
    borderTopWidth: 0.5,
    borderTopColor: Colors.goldBorder,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
  },
});

export default DressDetailScreen;
