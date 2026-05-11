import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';

function DressCardBase({ dress, onPress, onWishlist, isWishlisted = false, layout = 'rail', style }) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.card,
        layout === 'grid' ? styles.gridCard : null,
        style,
      ]}>
      <View style={styles.imageWrap}>
        <Image
          source={{ uri: dress.photos?.[0] }}
          style={styles.image}
          contentFit="cover"
          transition={180}
        />
        <Pressable onPress={onWishlist} style={styles.wishlistButton} hitSlop={10}>
          <Ionicons
            name={isWishlisted ? 'heart' : 'heart-outline'}
            size={16}
            color={isWishlisted ? Colors.gold : Colors.muted}
          />
        </Pressable>
      </View>

      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={1}>
          {dress.title}
        </Text>
        <Text style={styles.price}>{dress.currency} {dress.price.toLocaleString('en-GH', {
          minimumFractionDigits: 2,
        })}</Text>
        <Text style={styles.tailor} numberOfLines={1}>
          {dress.tailorName}
        </Text>
        <View style={styles.ratingRow}>
          <Ionicons name="star" size={10} color={Colors.gold} />
          <Text style={styles.ratingText}>
            {dress.rating.toFixed(1)} ({dress.reviewCount})
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

export const DressCard = memo(DressCardBase);

const styles = StyleSheet.create({
  card: {
    width: 148,
    borderRadius: 12,
    borderWidth: 0.5,
    borderColor: Colors.goldBorder,
    backgroundColor: Colors.white,
    overflow: 'hidden',
    marginRight: 12,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  gridCard: {
    width: '100%',
    marginRight: 0,
    marginBottom: 12,
  },
  imageWrap: {
    height: 160,
    backgroundColor: Colors.creamDark,
  },
  image: {
    height: '100%',
    width: '100%',
  },
  wishlistButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    padding: 10,
    backgroundColor: Colors.white,
  },
  title: {
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
    fontSize: 13,
  },
  price: {
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
    fontSize: 14,
    marginTop: 2,
  },
  tailor: {
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 11,
    marginTop: 2,
  },
  ratingRow: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingText: {
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 10,
  },
});

export default DressCard;
