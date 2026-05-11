import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';

const faqs = [
  ['How do I place an order?', 'Open any dress, choose size, and tap Order now.'],
  ['Can I request custom tailoring?', 'Yes. Use the Request custom style action from a dress or tailor profile.'],
  ['Where are my measurements stored?', 'In your private measurement profiles with role-based access controls.'],
];

export function HelpCenterScreen() {
  return (
    <SafeAreaView style={styles.scaffold}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Help center</Text>
        {faqs.map(([question, answer]) => (
          <View key={question} style={styles.card}>
            <Text style={styles.question}>{question}</Text>
            <Text style={styles.answer}>{answer}</Text>
          </View>
        ))}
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
    marginBottom: 10,
  },
  question: { color: Colors.ink, fontFamily: Typography.bodyMedium, fontSize: 14 },
  answer: { marginTop: 4, color: Colors.muted, fontFamily: Typography.body, fontSize: 13, lineHeight: 20 },
});

export default HelpCenterScreen;
