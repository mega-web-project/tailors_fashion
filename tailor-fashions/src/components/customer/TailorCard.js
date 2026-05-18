import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';

function VendorCardBase({ tailor, onPress }) {
  const specialties = Array.isArray(tailor.specialties) ? tailor.specialties : [];
  const initials = (tailor.shopName || 'Tailor')
    .split(' ')
    .map((word) => word[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  const imageUri = tailor.avatarImage || tailor.coverImage || undefined;

  return (
    <Pressable onPress={onPress} style={styles.card}>
      <View style={styles.imageWrap}>
        <Image source={imageUri ? { uri: imageUri } : undefined} style={styles.image} contentFit="cover" transition={180} />
        <View style={styles.imageScrim} />
        <View style={styles.topAccent} />
        {tailor.isVerified ? (
          <View style={styles.verifiedBadge}>
            <Ionicons name="checkmark" size={9} color={Colors.white} />
          </View>
        ) : null}
        <View style={styles.avatarChip}>
          <Text style={styles.initials}>{initials}</Text>
        </View>
      </View>

      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>
          {tailor.shopName}
        </Text>

        <View style={styles.ratingPill}>
          <Ionicons name="star" size={10} color={Colors.gold} />
          <Text style={styles.ratingText}>
            {Number(tailor.rating ?? 0).toFixed(1)} ({tailor.reviewCount ?? 0})
          </Text>
        </View>

        <Text style={styles.specialties} numberOfLines={2}>
          {specialties.join(' • ')}
        </Text>

        <View style={styles.footerRow}>
          <View style={styles.locationPill}>
            <Ionicons name="pin-outline" size={10} color={Colors.muted} />
            <Text style={styles.locationText} numberOfLines={1}>
              {tailor.location}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={12} color={Colors.gold} />
        </View>
      </View>
    </Pressable>
  );
}

export const VendorCard = memo(VendorCardBase);
export const TailorCard = VendorCard;

const styles = StyleSheet.create({
  card: {
    width: 176,
    marginRight: 12,
    backgroundColor: Colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 5 },
    elevation: 3,
  },
  imageWrap: {
    height: 112,
    backgroundColor: Colors.creamDark,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imageScrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(26,18,9,0.22)',
  },
  topAccent: {
    position: 'absolute',
    top: 12,
    left: 12,
    width: 42,
    height: 4,
    borderRadius: 999,
    backgroundColor: Colors.gold,
  },
  verifiedBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.tealLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarChip: {
    position: 'absolute',
    bottom: -18,
    left: 12,
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.goldBorder,
  },
  initials: {
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
    fontSize: 14,
  },
  body: {
    paddingHorizontal: 14,
    paddingTop: 26,
    paddingBottom: 14,
  },
  name: {
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
    fontSize: 14,
  },
  ratingPill: {
    marginTop: 6,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.goldPale,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  ratingText: {
    color: Colors.inkSoft,
    fontFamily: Typography.body,
    fontSize: 10,
  },
  specialties: {
    marginTop: 10,
    minHeight: 32,
    color: Colors.inkSoft,
    fontFamily: Typography.body,
    fontSize: 11,
    lineHeight: 16,
  },
  footerRow: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  locationPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: Colors.cream,
  },
  locationText: {
    flex: 1,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 10,
  },
});

export default VendorCard;
