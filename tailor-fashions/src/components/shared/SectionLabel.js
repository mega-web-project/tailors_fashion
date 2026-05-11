import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';

export function SectionLabel({ text, actionLabel, onAction }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{text.toUpperCase()}</Text>
      {actionLabel ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text style={styles.action}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    paddingHorizontal: 16,
    marginTop: 20,
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    color: Colors.muted,
    fontFamily: Typography.bodyMedium,
    fontSize: 11,
    letterSpacing: 0.7,
  },
  action: {
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
    fontSize: 12,
  },
});

export default SectionLabel;
