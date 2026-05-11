import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';

function TailorCardBase({ tailor, onPress }) {
  const initials = tailor.shopName
    .split(' ')
    .map((word) => word[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <Pressable onPress={onPress} style={styles.card}>
      <View style={styles.avatar}>
        <Text style={styles.initials}>{initials}</Text>
        {tailor.isVerified ? (
          <View style={styles.verifiedBadge}>
            <Ionicons name="checkmark" size={10} color={Colors.white} />
          </View>
        ) : null}
      </View>
      <Text style={styles.name} numberOfLines={1}>
        {tailor.shopName}
      </Text>
      <Text style={styles.specialties} numberOfLines={1}>
        {tailor.specialties.join(' • ')}
      </Text>
      <View style={styles.ratingRow}>
        <Ionicons name="star" size={10} color={Colors.gold} />
        <Text style={styles.ratingText}>
          {tailor.rating.toFixed(1)} ({tailor.reviewCount})
        </Text>
      </View>
    </Pressable>
  );
}

export const TailorCard = memo(TailorCardBase);

const styles = StyleSheet.create({
  card: {
    width: 140,
    marginRight: 10,
    backgroundColor: Colors.white,
    borderRadius: 12,
    borderWidth: 0.5,
    borderColor: Colors.goldBorder,
    padding: 12,
    alignItems: 'center',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.goldPale,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
    fontSize: 16,
  },
  verifiedBadge: {
    position: 'absolute',
    right: -1,
    bottom: -1,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.tealLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    marginTop: 8,
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
    fontSize: 13,
    textAlign: 'center',
  },
  specialties: {
    marginTop: 2,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 10,
    textAlign: 'center',
  },
  ratingRow: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  ratingText: {
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 10,
  },
});

export default TailorCard;
