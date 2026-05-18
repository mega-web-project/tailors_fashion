import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';
import { formatGHS } from '@/src/services/tailor.service';

function TransactionRowBase({ transaction }) {
  const isCredit = transaction.type === 'credit';
  const iconName = isCredit ? 'arrow-down' : 'arrow-up';
  const iconBg = isCredit ? Colors.tealPale : Colors.errorPale;
  const iconColor = isCredit ? Colors.teal : Colors.error;

  return (
    <View style={styles.card}>
      <View style={[styles.iconWrap, { backgroundColor: iconBg }]}>
        <Ionicons name={iconName} size={16} color={iconColor} />
      </View>
      <View style={styles.content}>
        <Text style={styles.title} numberOfLines={1}>
          {transaction.title}
        </Text>
        <Text style={styles.date}>{transaction.date}</Text>
      </View>
      <Text style={[styles.amount, { color: iconColor }]}>
        {`${isCredit ? '+' : '-'}${formatGHS(transaction.amount)}`}
      </Text>
    </View>
  );
}

export const TransactionRow = memo(TransactionRowBase);

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.white,
    borderWidth: 0.5,
    borderColor: Colors.goldBorder,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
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
    fontSize: 13,
  },
  date: {
    marginTop: 2,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 10,
  },
  amount: {
    fontFamily: Typography.bodyMedium,
    fontSize: 14,
    textAlign: 'right',
  },
});

export default TransactionRow;
