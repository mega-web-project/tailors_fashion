import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';

function getInitials(name = '') {
  return String(name)
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

export function UserAvatar({
  uri,
  name,
  size = 40,
  backgroundColor = Colors.goldPale,
  borderColor = 'rgba(184,146,42,0.18)',
  textColor = Colors.gold,
  imageContentFit = 'cover',
}) {
  const initials = getInitials(name);
  const fontSize = Math.max(10, Math.round(size * 0.34));

  return (
    <View
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor,
          borderColor,
        },
      ]}>
      {uri ? (
        <Image source={{ uri }} style={styles.image} contentFit={imageContentFit} />
      ) : (
        <Text style={[styles.initials, { color: textColor, fontSize }]}>{initials || '?'}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    overflow: 'hidden',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.ink,
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
    elevation: 2,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  initials: {
    fontFamily: Typography.bodyMedium,
  },
});
