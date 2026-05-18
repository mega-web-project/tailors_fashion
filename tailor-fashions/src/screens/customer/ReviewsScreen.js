import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';
import { ReviewCard } from '@/src/components/customer/ReviewCard';
import { useCustomerStore } from '@/src/store/customerStore';

export function ReviewsScreen() {
  const reviews = useCustomerStore((state) => state.reviews);
  const isHydrated = useCustomerStore((state) => state.isHydrated);

  return (
    <SafeAreaView style={styles.scaffold}>
      <View style={styles.header}>
        <Text style={styles.title}>My reviews</Text>
      </View>
      {!isHydrated ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>Loading reviews</Text>
          <Text style={styles.emptySubtitle}>Pulling your review history from Firestore</Text>
        </View>
      ) : (
        <FlatList
          data={reviews}
          keyExtractor={(item) => `${item.reviewerName}-${item.createdAt}`}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => <ReviewCard review={item} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>No reviews yet</Text>
              <Text style={styles.emptySubtitle}>Your submitted reviews will appear here.</Text>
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
  emptyTitle: {
    color: Colors.ink,
    fontFamily: Typography.display,
    fontSize: 16,
  },
  emptySubtitle: {
    marginTop: 6,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 12,
    textAlign: 'center',
  },
});

export default ReviewsScreen;
