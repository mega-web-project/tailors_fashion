import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';
import { useCustomerStore } from '@/src/store/customerStore';

function formatNotificationTime(value) {
  if (!value) {
    return '';
  }

  if (typeof value === 'object' && value !== null && typeof value.toDate === 'function') {
    return value.toDate().toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  if (typeof value === 'object' && value !== null && 'seconds' in value) {
    return new Date(value.seconds * 1000).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  const parsed = new Date(value);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  return String(value);
}

export function NotificationsScreen() {
  const notifications = useCustomerStore((state) => state.notifications);
  const isHydrated = useCustomerStore((state) => state.isHydrated);

  return (
    <SafeAreaView style={styles.scaffold}>
      <View style={styles.header}>
        <Text style={styles.title}>Notifications</Text>
      </View>

      {!isHydrated ? (
        <View style={styles.empty}>
          <Text style={styles.titleText}>Loading notifications</Text>
          <Text style={styles.subtitleText}>Fetching your Firestore notifications...</Text>
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.cardBody}>{item.body}</Text>
              <Text style={styles.time}>{item.time || formatNotificationTime(item.createdAt)}</Text>
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.titleText}>No notifications yet</Text>
              <Text style={styles.subtitleText}>You’ll see order and message updates here.</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scaffold: { flex: 1, backgroundColor: Colors.cream },
  header: { paddingHorizontal: 16, paddingVertical: 16 },
  title: { color: Colors.ink, fontFamily: Typography.display, fontSize: 22 },
  listContent: { paddingHorizontal: 16, paddingBottom: 24 },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  titleText: {
    color: Colors.ink,
    fontFamily: Typography.display,
    fontSize: 16,
  },
  subtitleText: {
    marginTop: 6,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 12,
    textAlign: 'center',
  },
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
