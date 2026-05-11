import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';

export function AboutScreen() {
  return (
    <SafeAreaView style={styles.scaffold}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>About StitchMarket</Text>
        <View style={styles.card}>
          <Text style={styles.body}>
            StitchMarket is a premium fashion marketplace for customers, tailors, dressmakers,
            and designers. It combines luxury discovery, custom tailoring, measurements, orders,
            and messaging in one place.
          </Text>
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
  body: { color: Colors.muted, fontFamily: Typography.body, fontSize: 13, lineHeight: 20 },
});

export default AboutScreen;
