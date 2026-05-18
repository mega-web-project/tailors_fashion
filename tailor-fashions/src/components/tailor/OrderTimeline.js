import { memo, useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';

const steps = [
  { key: 'pending', label: 'Order placed' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'in_progress', label: 'In progress' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'completed', label: 'Delivered' },
];

function OrderTimelineBase({ currentStatus, timelineDates = {} }) {
  const currentIndex = Math.max(
    0,
    steps.findIndex((step) => step.key === currentStatus),
  );
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (currentIndex < 0 || currentIndex >= steps.length) {
      return undefined;
    }

    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.18,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
      ]),
    );

    animation.start();
    return () => animation.stop();
  }, [currentIndex, pulse]);

  return (
    <View style={styles.container}>
      {steps.map((step, index) => {
        const isPast = index < currentIndex;
        const isCurrent = index === currentIndex;
        const isFuture = index > currentIndex;

        return (
          <View key={step.key} style={styles.row}>
            <View style={styles.markerColumn}>
              <Animated.View
                style={[
                  styles.dot,
                  isPast && styles.dotPast,
                  isCurrent && styles.dotCurrent,
                  isFuture && styles.dotFuture,
                  isCurrent ? { transform: [{ scale: pulse }] } : null,
                ]}
              />
              {index < steps.length - 1 ? (
                <View
                  style={[
                    styles.connector,
                    isPast && styles.connectorPast,
                    isFuture && styles.connectorFuture,
                  ]}
                />
              ) : null}
            </View>
            <View style={styles.content}>
              <Text
                style={[
                  styles.label,
                  isPast && styles.labelPast,
                  isCurrent && styles.labelCurrent,
                  isFuture && styles.labelFuture,
                ]}>
                {step.label}
              </Text>
              <Text style={[styles.date, isFuture && styles.labelFuture]}>
                {timelineDates[step.key] || timelineDates[step.label] || ''}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

export const OrderTimeline = memo(OrderTimelineBase);

const styles = StyleSheet.create({
  container: {
    gap: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  markerColumn: {
    width: 20,
    alignItems: 'center',
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 4,
  },
  dotPast: {
    backgroundColor: Colors.gold,
  },
  dotCurrent: {
    backgroundColor: Colors.gold,
  },
  dotFuture: {
    backgroundColor: Colors.creamDark,
  },
  connector: {
    width: 2,
    flex: 1,
    marginTop: 2,
    minHeight: 28,
    borderRadius: 1,
  },
  connectorPast: {
    backgroundColor: Colors.gold,
  },
  connectorFuture: {
    backgroundColor: Colors.creamDark,
    borderStyle: 'dashed',
  },
  content: {
    flex: 1,
    paddingBottom: 12,
  },
  label: {
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 12,
  },
  labelPast: {
    color: Colors.ink,
  },
  labelCurrent: {
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
  },
  labelFuture: {
    color: Colors.muted,
  },
  date: {
    marginTop: 2,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 10,
  },
});

export default OrderTimeline;
