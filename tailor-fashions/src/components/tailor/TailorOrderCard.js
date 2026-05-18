import { memo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';
import { formatGHS } from '@/src/services/tailor.service';
import StatusBadgeView from '@/src/components/tailor/StatusBadge';

function TailorOrderCardBase({ order, onAccept, onDecline, onUpdateStatus, onMessage }) {
  const [expanded, setExpanded] = useState(false);
  const thumbnail = order.thumbnail || order.photo || order.photos?.[0] || null;
  const measurement = order.measurementProfile || order.measurements || {};
  const cells = [
    ['Bust', measurement.bust ?? measurement.chest],
    ['Waist', measurement.waist],
    ['Hips', measurement.hips ?? measurement.hip],
    ['Shoulder', measurement.shoulder],
    ['Height', measurement.height],
    ['Inseam', measurement.inseam],
  ];

  const renderActions = () => {
    if (order.status === 'pending') {
      return (
        <View style={styles.actionRow}>
          <Pressable onPress={() => onAccept?.(order)} style={[styles.primaryAction, styles.flexAction]}>
            <Text style={styles.primaryActionText}>Accept order</Text>
          </Pressable>
          <Pressable onPress={() => onDecline?.(order)} style={styles.outlineAction}>
            <Text style={styles.outlineActionText}>Decline</Text>
          </Pressable>
        </View>
      );
    }

    if (order.status === 'accepted') {
      return (
        <View style={styles.actionRow}>
          <Pressable
            onPress={() => onUpdateStatus?.(order, 'in_progress')}
            style={[styles.primaryAction, styles.flexAction]}>
            <Text style={styles.primaryActionText}>Start making</Text>
          </Pressable>
          <Pressable onPress={() => onMessage?.(order)} style={[styles.outlineAction, styles.flexAction]}>
            <Text style={styles.outlineActionText}>Message</Text>
          </Pressable>
        </View>
      );
    }

    if (order.status === 'in_progress') {
      return (
        <View style={styles.actionRow}>
          <Pressable
            onPress={() => onUpdateStatus?.(order, 'shipped')}
            style={[styles.primaryAction, styles.flexAction]}>
            <Text style={styles.primaryActionText}>Mark as shipped</Text>
          </Pressable>
          <Pressable onPress={() => onMessage?.(order)} style={[styles.outlineAction, styles.flexAction]}>
            <Text style={styles.outlineActionText}>Message</Text>
          </Pressable>
        </View>
      );
    }

    if (order.status === 'shipped') {
      return (
        <View style={styles.noticeRow}>
          <Ionicons name="cube-outline" size={14} color={Colors.muted} />
          <Text style={styles.noticeText}>Waiting for customer to confirm delivery</Text>
        </View>
      );
    }

    if (order.status === 'completed') {
      return (
        <>
          <View style={styles.successRow}>
            <Ionicons name="checkmark-circle" size={14} color={Colors.teal} />
            <Text style={styles.successText}>Order completed</Text>
            <Text style={styles.successText}>
              - {formatGHS(order.tailorEarns ?? order.earnings ?? order.price ?? order.totalAmount ?? 0)}
            </Text>
          </View>
          <View style={styles.actionRow}>
            <Pressable
              onPress={() => onUpdateStatus?.(order, 'view')}
              style={[styles.outlineAction, styles.flexAction]}>
              <Text style={styles.outlineActionText}>View details</Text>
            </Pressable>
          </View>
        </>
      );
    }

    if (order.status === 'disputed') {
      return (
        <>
          <View style={styles.errorRow}>
            <Ionicons name="warning-outline" size={14} color={Colors.error} />
            <Text style={styles.errorText}>Dispute raised by customer - contact support</Text>
          </View>
          <View style={styles.actionRow}>
            <Pressable
              onPress={() => onUpdateStatus?.(order, 'support')}
              style={[styles.primaryAction, styles.flexAction]}>
              <Text style={styles.primaryActionText}>Contact support</Text>
            </Pressable>
          </View>
        </>
      );
    }

    return null;
  };

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        {thumbnail ? (
          <Image
            source={{ uri: thumbnail }}
            style={styles.thumbnail}
            placeholder={{ color: Colors.creamDark }}
            contentFit="cover"
          />
        ) : (
          <View style={styles.thumbnailPlaceholder} />
        )}
        <View style={styles.topContent}>
          <View style={styles.titleRow}>
            <Text style={styles.title} numberOfLines={1}>
              {order.title || order.dressTitle || 'Custom order'}
            </Text>
            <StatusBadgeView status={order.status} />
          </View>
          <Text style={styles.customer}>From {order.customer?.name || order.customerName || 'Customer'}</Text>
          {order.type === 'custom' ? (
            <View style={styles.orderTypeBadge}>
              <Text style={styles.orderTypeText}>Custom order</Text>
            </View>
          ) : null}
          <Text style={styles.price}>{formatGHS(order.totalAmount ?? order.price ?? 0)}</Text>
          <Text style={styles.date}>{order.createdAtLabel || order.createdAtLabelText || order.date || ''}</Text>
        </View>
      </View>

      {order.measurementProfileId || order.measurements ? (
        <View style={styles.measurementBox}>
          <Text style={styles.sectionLabel}>CUSTOMER MEASUREMENTS</Text>
          <View style={styles.grid}>
            {cells.map(([label, value]) => (
              <View key={label} style={styles.cell}>
                <Text style={styles.cellValue}>{value ?? '--'}</Text>
                <Text style={styles.cellLabel}>{label.toUpperCase()}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {order.customDescription ? (
        <View style={styles.descriptionBox}>
          <Text style={styles.sectionLabel}>CUSTOMER&apos;S STYLE REQUEST</Text>
          <Text style={styles.description} numberOfLines={expanded ? undefined : 4}>
            {order.customDescription}
          </Text>
          {String(order.customDescription).length > 120 ? (
            <Pressable onPress={() => setExpanded((value) => !value)}>
              <Text style={styles.moreText}>{expanded ? 'Show less' : 'Show more'}</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      <View style={styles.actions}>{renderActions()}</View>
    </View>
  );
}

export const TailorOrderCard = memo(TailorOrderCardBase);

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    borderWidth: 0.5,
    borderColor: Colors.goldBorder,
    padding: 14,
    marginBottom: 10,
  },
  topRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  thumbnail: {
    width: 52,
    height: 52,
    borderRadius: 10,
    backgroundColor: Colors.creamDark,
  },
  thumbnailPlaceholder: {
    width: 52,
    height: 52,
    borderRadius: 10,
    backgroundColor: Colors.creamDark,
  },
  topContent: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: {
    flex: 1,
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
    fontSize: 14,
  },
  customer: {
    marginTop: 2,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 11,
  },
  orderTypeBadge: {
    alignSelf: 'flex-start',
    marginTop: 4,
    backgroundColor: Colors.progressBg,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  orderTypeText: {
    color: Colors.progressText,
    fontFamily: Typography.bodyMedium,
    fontSize: 10,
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
  measurementBox: {
    marginTop: 10,
    backgroundColor: Colors.goldPale,
    borderRadius: 8,
    padding: 8,
  },
  descriptionBox: {
    marginTop: 8,
    backgroundColor: Colors.cream,
    borderRadius: 8,
    padding: 8,
  },
  sectionLabel: {
    color: Colors.muted,
    fontFamily: Typography.bodyMedium,
    fontSize: 10,
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  cell: {
    width: '31.5%',
    backgroundColor: Colors.white,
    borderRadius: 5,
    paddingVertical: 7,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  cellValue: {
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
    fontSize: 11,
  },
  cellLabel: {
    marginTop: 2,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 8,
  },
  description: {
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 11,
    lineHeight: 18,
  },
  moreText: {
    marginTop: 6,
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
    fontSize: 10,
  },
  actions: {
    marginTop: 12,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  primaryAction: {
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  flexAction: {
    flex: 1,
  },
  primaryActionText: {
    color: Colors.white,
    fontFamily: Typography.bodyMedium,
    fontSize: 13,
  },
  outlineAction: {
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    backgroundColor: Colors.white,
  },
  outlineActionText: {
    color: Colors.inkSoft,
    fontFamily: Typography.bodyMedium,
    fontSize: 13,
  },
  noticeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 8,
    borderRadius: 8,
    backgroundColor: Colors.goldPale,
  },
  noticeText: {
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 11,
  },
  successRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 8,
    borderRadius: 8,
    backgroundColor: Colors.tealPale,
    flexWrap: 'wrap',
  },
  successText: {
    color: Colors.teal,
    fontFamily: Typography.bodyMedium,
    fontSize: 11,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 8,
    borderRadius: 8,
    backgroundColor: Colors.errorPale,
  },
  errorText: {
    color: Colors.error,
    fontFamily: Typography.bodyMedium,
    fontSize: 11,
    flex: 1,
  },
});

export default TailorOrderCard;
