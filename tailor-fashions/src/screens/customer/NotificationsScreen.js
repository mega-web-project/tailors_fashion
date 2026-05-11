import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';

const notifications = [
  { id: '1', title: 'Order update', body: 'Your bridal gown is now in progress.', time: '2h ago' },
  { id: '2', title: 'New message', body: 'Royal Stitch House replied to your note.', time: '5h ago' },
  { id: '3', title: 'Delivery scheduled', body: 'Corporate Linen Set will arrive tomorrow.', time: 'Yesterday' },
];

export function NotificationsScreen() {
  return (
    <SafeAreaView style={styles.scaffold}>
      <View style={styles.header}>
        <Text style={styles.title}>Notifications</Text>
      </View>
      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{item.title}</Text>
            <Text style={styles.cardBody}>{item.body}</Text>
            <Text style={styles.time}>{item.time}</Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scaffold: { flex: 1, backgroundColor: Colors.cream },
  header: { paddingHorizontal: 16, paddingVertical: 16 },
  title: { color: Colors.ink, fontFamily: Typography.display, fontSize: 22 },
  listContent: { paddingHorizontal: 16, paddingBottom: 24 },
  card: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    borderWidth: 0.5,
    borderColor: Colors.goldBorder,
    padding: 14,
    marginBottom: 10,
  },
  cardTitle: { color: Colors.ink, fontFamily: Typography.bodyMedium, fontSize: 14 },
  cardBody: { marginTop: 4, color: Colors.muted, fontFamily: Typography.body, fontSize: 12 },
  time: { marginTop: 6, color: Colors.muted, fontFamily: Typography.body, fontSize: 10 },
});

export default NotificationsScreen;
