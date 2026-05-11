import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';

function MeasurementProfileCardBase({ profile, onPress, onEdit }) {
  const cells = [
    ['Bust', profile.bust],
    ['Waist', profile.waist],
    ['Hips', profile.hips],
    ['Inseam', profile.inseam],
    ['Shoulder', profile.shoulder],
    ['Height', profile.height],
  ];

  return (
    <Pressable onPress={onPress} style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.label}>{profile.label}</Text>
        <Pressable onPress={onEdit} hitSlop={8}>
          <Ionicons name="create-outline" size={16} color={Colors.gold} />
        </Pressable>
      </View>

      <View style={styles.grid}>
        {cells.map(([itemLabel, value]) => (
          <View key={itemLabel} style={styles.cell}>
            <Text style={styles.value}>{value ?? '--'}</Text>
            <Text style={styles.cellLabel}>{itemLabel.toUpperCase()}</Text>
          </View>
        ))}
      </View>

      {profile.notes ? <Text style={styles.notes}>{profile.notes}</Text> : null}
    </Pressable>
  );
}

export const MeasurementProfileCard = memo(MeasurementProfileCardBase);

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    borderWidth: 0.5,
    borderColor: Colors.goldBorder,
    padding: 14,
    marginBottom: 10,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
    fontSize: 14,
  },
  grid: {
    marginTop: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  cell: {
    width: '31.5%',
    alignItems: 'center',
    backgroundColor: Colors.goldPale,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  value: {
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
    fontSize: 14,
  },
  cellLabel: {
    marginTop: 2,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 10,
    letterSpacing: 0.5,
  },
  notes: {
    marginTop: 8,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 11,
    fontStyle: 'italic',
  },
});

export default MeasurementProfileCard;
