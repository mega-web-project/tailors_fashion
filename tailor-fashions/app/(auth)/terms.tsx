import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import Colors from '@/src/theme/colors';
import Typography from '@/src/theme/typography';
import Spacing from '@/src/theme/spacing';

export default function TermsScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <Text style={styles.kicker}>StitchMarket</Text>
          <Text style={styles.title}>Terms and Conditions</Text>
          <Text style={styles.body}>
            This placeholder screen keeps the login flow complete. Replace this content with your
            production legal copy when it is ready.
          </Text>
        </View>

        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backButtonText}>Go back</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.cream,
  },
  content: {
    flexGrow: 1,
    padding: Spacing.xl,
    justifyContent: 'center',
  },
  card: {
    backgroundColor: Colors.white,
    borderColor: Colors.goldBorder,
    borderWidth: 1,
    borderRadius: 20,
    padding: Spacing.xl,
    gap: Spacing.md,
    shadowColor: Colors.ink,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  kicker: {
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  title: {
    color: Colors.ink,
    fontFamily: Typography.display,
    fontSize: 28,
    lineHeight: 34,
  },
  body: {
    color: Colors.inkSoft,
    fontFamily: Typography.body,
    fontSize: 14,
    lineHeight: 22,
  },
  backButton: {
    marginTop: Spacing.lg,
    alignSelf: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  backButtonText: {
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
    fontSize: 14,
  },
});
