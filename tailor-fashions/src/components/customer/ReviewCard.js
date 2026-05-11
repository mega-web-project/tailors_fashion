import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';

function ReviewCardBase({ review }) {
  const initials = review.reviewerName
    .split(' ')
    .map((word) => word[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.avatar}>
          <Text style={styles.initials}>{initials}</Text>
        </View>
        <View style={styles.meta}>
          <Text style={styles.name}>{review.reviewerName}</Text>
          <View style={styles.ratingRow}>
            {Array.from({ length: 5 }).map((_, index) => (
              <Ionicons
                key={index}
                name="star"
                size={11}
                color={index < review.rating ? Colors.gold : Colors.creamDark}
              />
            ))}
            <Text style={styles.date}>{review.createdAt}</Text>
          </View>
        </View>
      </View>
      <Text style={styles.comment}>{review.comment}</Text>
    </View>
  );
}

export const ReviewCard = memo(ReviewCardBase);

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    borderWidth: 0.5,
    borderColor: Colors.goldBorder,
    padding: 12,
    marginBottom: 8,
  },
  headerRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.goldPale,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
    fontSize: 12,
  },
  meta: {
    flex: 1,
  },
  name: {
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
    fontSize: 13,
  },
  ratingRow: {
    marginTop: 3,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  date: {
    marginLeft: 6,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 10,
  },
  comment: {
    marginTop: 8,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 13,
    lineHeight: 21,
  },
});

export default ReviewCard;
