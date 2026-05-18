import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';

function MetricTileBase({ value, label, bg = Colors.goldPale, valueColor = Colors.gold }) {
  return (
    <View style={[styles.card, { backgroundColor: bg }]}>
      <Text style={[styles.value, { color: valueColor }]}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

export const MetricTile = memo(MetricTileBase);

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 0.5,
    borderColor: Colors.goldBorder,
    padding: 14,
  },
  value: {
    fontFamily: Typography.display,
    fontSize: 18,
  },
  label: {
    marginTop: 4,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 11,
  },
});

export default MetricTile;
