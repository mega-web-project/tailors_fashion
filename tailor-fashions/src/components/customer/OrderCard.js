import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';

const statusMap = {
  pending: { bg: Colors.pendingBg, text: Colors.pendingText, label: 'Pending' },
  accepted: { bg: Colors.pendingBg, text: Colors.pendingText, label: 'Accepted' },
  in_progress: { bg: Colors.progressBg, text: Colors.progressText, label: 'In progress' },
  shipped: { bg: Colors.shippedBg, text: Colors.shippedText, label: 'Shipped' },
  completed: { bg: '#E1F5EE', text: Colors.tealText, label: 'Delivered' },
  cancelled: { bg: Colors.errorPale, text: '#993C1D', label: 'Cancelled' },
  disputed: { bg: Colors.errorPale, text: '#993C1D', label: 'Disputed' },
};

function OrderCardBase({ order, onPress }) {
  const status = statusMap[order.status] ?? statusMap.pending;

  return (
    <Pressable onPress={onPress} style={styles.card}>
      <View style={styles.row}>
        <Image source={{ uri: order.thumbnail }} style={styles.thumbnail} contentFit="cover" />
        <View style={styles.content}>
          <View style={styles.titleRow}>
            <Text style={styles.name} numberOfLines={1}>
              {order.dressTitle}
            </Text>
            <View style={[styles.badge, { backgroundColor: status.bg }]}>
              <Text style={[styles.badgeText, { color: status.text }]}>{status.label}</Text>
            </View>
          </View>
          <Text style={styles.tailor}>{order.tailorName}</Text>
          <Text style={styles.price}>
            GHS {order.totalAmount.toLocaleString('en-GH', { minimumFractionDigits: 2 })}
          </Text>
          <Text style={styles.date}>{order.createdAt}</Text>
          {order.progress != null ? (
            <View style={styles.progressBlock}>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${order.progress}%` }]} />
              </View>
              <Text style={styles.stepLabel}>
                Step {order.step || 1} of 5 - {order.statusMessage || order.status.replace('_', ' ')}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

export const OrderCard = memo(OrderCardBase);

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    borderWidth: 0.5,
    borderColor: Colors.goldBorder,
    padding: 14,
    marginBottom: 10,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  thumbnail: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: Colors.creamDark,
  },
  content: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  name: {
    flex: 1,
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
    fontSize: 13,
  },
  tailor: {
    marginTop: 2,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 11,
  },
  price: {
    marginTop: 4,
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
    fontSize: 13,
  },
  date: {
    marginTop: 2,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 10,
  },
  badge: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeText: {
    fontFamily: Typography.bodyMedium,
    fontSize: 10,
  },
  progressBlock: {
    marginTop: 8,
    gap: 4,
  },
  progressTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.creamDark,
    overflow: 'hidden',
  },
  progressFill: {
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.gold,
  },
  stepLabel: {
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 10,
  },
});

export default OrderCard;
