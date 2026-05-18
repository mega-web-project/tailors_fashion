import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';
import { formatGHS } from '@/src/services/tailor.service';

function EarningsRowBase({ transaction }) {
  const isCredit = transaction.type === 'credit';
  const iconName = isCredit ? 'arrow-down' : 'arrow-up';
  const iconBg = isCredit ? Colors.tealPale : Colors.errorPale;
  const iconColor = isCredit ? Colors.teal : Colors.error;
  const amountLabel = `${isCredit ? '+' : '-'}${formatGHS(transaction.amount)}`;

  return (
    <View style={styles.row}>
      <View style={[styles.iconWrap, { backgroundColor: iconBg }]}>
        <Ionicons name={iconName} size={16} color={iconColor} />
      </View>
      <View style={styles.content}>
        <Text style={styles.title} numberOfLines={1}>
          {transaction.title}
        </Text>
        <Text style={styles.date}>{transaction.date}</Text>
      </View>
      <Text style={[styles.amount, { color: iconColor }]}>{amountLabel}</Text>
    </View>
  );
}

export const EarningsRow = memo(EarningsRowBase);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
  },
  title: {
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
    fontSize: 12,
  },
  date: {
    marginTop: 2,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 10,
  },
  amount: {
    fontFamily: Typography.bodyMedium,
    fontSize: 13,
    textAlign: 'right',
  },
});

export default EarningsRow;
