import { memo } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';
import { formatGHS } from '@/src/services/tailor.service';

function ListingCardBase({ listing, onToggle, onEdit, onDelete }) {
  const cover = listing.photos?.[0] ?? null;

  return (
    <View style={styles.card}>
      <View style={styles.imageWrap}>
        {cover ? (
          <Image
            source={{ uri: cover }}
            style={styles.image}
            placeholder={{ color: Colors.creamDark }}
            contentFit="cover"
          />
        ) : (
          <View style={styles.placeholder} />
        )}
        <View style={styles.switchWrap}>
          <Switch
            value={Boolean(listing.isAvailable)}
            onValueChange={(value) => onToggle?.(listing.id, value)}
            trackColor={{ false: Colors.creamDark, true: Colors.gold }}
            thumbColor={Colors.white}
          />
        </View>
      </View>

      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={1}>
          {listing.title}
        </Text>
        <Text style={styles.price}>{typeof listing.price === 'number' ? formatGHS(listing.price) : listing.price}</Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText} numberOfLines={1}>
            {listing.category}
          </Text>
        </View>
      </View>

      <View style={styles.actions}>
        <Pressable onPress={() => onEdit?.(listing)} style={styles.editButton}>
          <Text style={styles.editLabel}>Edit</Text>
        </Pressable>
        <Pressable onPress={() => onDelete?.(listing)} style={styles.deleteButton}>
          <Ionicons name="trash-outline" size={14} color={Colors.error} />
        </Pressable>
      </View>
    </View>
  );
}

export const ListingCard = memo(ListingCardBase);

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: Colors.white,
    borderRadius: 12,
    borderWidth: 0.5,
    borderColor: Colors.goldBorder,
    overflow: 'hidden',
    shadowColor: Colors.ink,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  imageWrap: {
    height: 140,
    backgroundColor: Colors.creamDark,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    flex: 1,
    backgroundColor: Colors.creamDark,
  },
  switchWrap: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  info: {
    padding: 10,
  },
  title: {
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
    fontSize: 13,
  },
  price: {
    marginTop: 2,
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
    fontSize: 13,
  },
  badge: {
    marginTop: 4,
    alignSelf: 'flex-start',
    backgroundColor: Colors.goldPale,
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  badgeText: {
    color: Colors.pendingText,
    fontFamily: Typography.body,
    fontSize: 10,
  },
  actions: {
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 10,
    paddingBottom: 10,
    paddingTop: 8,
    borderTopWidth: 0.5,
    borderTopColor: Colors.goldBorder,
  },
  editButton: {
    flex: 1,
    height: 30,
    borderRadius: 8,
    borderWidth: 0.5,
    borderColor: Colors.goldBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editLabel: {
    color: Colors.inkSoft,
    fontFamily: Typography.bodyMedium,
    fontSize: 11,
  },
  deleteButton: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderWidth: 0.5,
    borderColor: Colors.errorPale,
    backgroundColor: Colors.errorPale,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default ListingCard;
