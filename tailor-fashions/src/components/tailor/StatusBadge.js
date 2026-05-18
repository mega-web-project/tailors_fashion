import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';

const statusMap = {
  pending: { bg: Colors.pendingBg, text: Colors.pendingText, label: 'Pending' },
  accepted: { bg: Colors.acceptedBg, text: Colors.acceptedText, label: 'Accepted' },
  in_progress: { bg: Colors.progressBg, text: Colors.progressText, label: 'In progress' },
  shipped: { bg: Colors.shippedBg, text: Colors.shippedText, label: 'Shipped' },
  completed: { bg: Colors.completedBg, text: Colors.completedText, label: 'Completed' },
  cancelled: { bg: Colors.cancelledBg, text: Colors.cancelledText, label: 'Cancelled' },
  disputed: { bg: Colors.disputedBg, text: Colors.disputedText, label: 'Disputed' },
};

const fallbackStatus = { bg: Colors.goldPale, text: Colors.gold, label: 'Pending' };

function StatusBadgeBase({ status, style, textStyle }) {
  const item = statusMap[status] ?? fallbackStatus;

  return (
    <View style={[styles.badge, { backgroundColor: item.bg }, style]}>
      <Text style={[styles.text, { color: item.text }, textStyle]}>{item.label}</Text>
    </View>
  );
}

export const StatusBadge = memo(StatusBadgeBase);

const styles = StyleSheet.create({
  badge: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  text: {
    fontFamily: Typography.bodyMedium,
    fontSize: 10,
  },
});

export default StatusBadge;
