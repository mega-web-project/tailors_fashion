import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';
import { DressCard } from '@/src/components/customer/DressCard';
import { Button } from '@/src/components/ui/button';
import { useCustomerStore } from '@/src/store/customerStore';

export function WishlistScreen() {
  const router = useRouter();
  const dresses = useCustomerStore((state) => state.dresses);
  const wishlist = useCustomerStore((state) => state.wishlist);
  const toggleWishlist = useCustomerStore((state) => state.toggleWishlist);
  const saved = dresses.filter((dress) => wishlist.includes(dress.id));

  return (
    <SafeAreaView style={styles.scaffold}>
      <View style={styles.header}>
        <Text style={styles.title}>Saved dresses</Text>
      </View>

      {saved.length === 0 ? (
        <View style={styles.empty}>
          <View style={styles.emptyCircle} />
          <Text style={styles.emptyTitle}>No saved dresses yet</Text>
          <Text style={styles.emptySubtitle}>Tap the heart on any dress to add it here</Text>
          <View style={styles.buttonWrap}>
            <Button label="Browse dresses" onPress={() => router.push('/home')} />
          </View>
        </View>
      ) : (
        <FlatList
          data={saved}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <DressCard
              dress={item}
              layout="grid"
              isWishlisted
              onWishlist={() => toggleWishlist(item.id)}
              onPress={() => router.push(`/dress/${item.id}`)}
            />
          )}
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
  emptyCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.creamDark,
    marginBottom: 14,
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
  },
  buttonWrap: {
    marginTop: 14,
  },
});

export default WishlistScreen;
