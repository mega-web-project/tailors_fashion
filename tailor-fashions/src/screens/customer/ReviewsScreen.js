import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';
import { ReviewCard } from '@/src/components/customer/ReviewCard';
import { useCustomerStore } from '@/src/store/customerStore';

export function ReviewsScreen() {
  const reviews = useCustomerStore((state) => state.reviews);

  return (
    <SafeAreaView style={styles.scaffold}>
      <View style={styles.header}>
        <Text style={styles.title}>My reviews</Text>
      </View>
      <FlatList
        data={reviews}
        keyExtractor={(item) => `${item.reviewerName}-${item.createdAt}`}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => <ReviewCard review={item} />}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scaffold: { flex: 1, backgroundColor: Colors.cream },
  header: { paddingHorizontal: 16, paddingVertical: 16 },
  title: { color: Colors.ink, fontFamily: Typography.display, fontSize: 22 },
  listContent: { paddingHorizontal: 16, paddingBottom: 24 },
});

export default ReviewsScreen;
