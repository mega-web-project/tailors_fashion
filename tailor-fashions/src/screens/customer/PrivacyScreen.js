import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';

const items = [
  'Measurements are private by default.',
  'Chat messages are scoped to the order.',
  'Vendor access is limited to order and portfolio data.',
  'App Check should be enabled before production release.',
];

export function PrivacyScreen() {
  return (
    <SafeAreaView style={styles.scaffold}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Privacy & security</Text>
        <View style={styles.card}>
          {items.map((item) => (
            <View key={item} style={styles.row}>
              <View style={styles.dot} />
              <Text style={styles.text}>{item}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scaffold: { flex: 1, backgroundColor: Colors.cream },
  content: { padding: 16, paddingBottom: 24 },
  title: { color: Colors.ink, fontFamily: Typography.display, fontSize: 22, marginBottom: 14 },
  card: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    borderWidth: 0.5,
    borderColor: Colors.goldBorder,
    padding: 14,
  },
  row: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', marginBottom: 10 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.gold, marginTop: 7 },
  text: { flex: 1, color: Colors.muted, fontFamily: Typography.body, fontSize: 13, lineHeight: 20 },
});

export default PrivacyScreen;
