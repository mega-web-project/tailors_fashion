import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';

function QuickActionCardBase({ icon, label, onPress }) {
  return (
    <Pressable onPress={onPress} style={styles.card}>
      <View style={styles.iconWrap}>
        <Ionicons name={icon} size={22} color={Colors.gold} />
      </View>
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

export const QuickActionCard = memo(QuickActionCardBase);

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: Colors.white,
    borderRadius: 12,
    borderWidth: 0.5,
    borderColor: Colors.goldBorder,
    padding: 14,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 108,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.goldPale,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    marginTop: 10,
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
    fontSize: 13,
    textAlign: 'center',
  },
});

export default QuickActionCard;
