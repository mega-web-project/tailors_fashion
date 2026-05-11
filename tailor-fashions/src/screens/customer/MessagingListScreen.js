import { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';
import { useCustomerStore } from '@/src/store/customerStore';
import { useAuthStore } from '@/src/stores/auth-store';
import { listenToChatConversations } from '@/src/services/chat.service';

export function MessagingListScreen() {
  const router = useRouter();
  const fallbackConversations = useCustomerStore((state) => state.conversations);
  const userId = useAuthStore((state) => state.firebaseUid ?? state.profile?.uid);
  const role = useAuthStore((state) => state.role ?? state.profile?.role ?? 'customer');
  const [liveConversations, setLiveConversations] = useState([]);

  useEffect(() => {
    if (!userId) {
      setLiveConversations([]);
      return undefined;
    }

    let unsubscribe = null;
    try {
      unsubscribe = listenToChatConversations(userId, setLiveConversations);
    } catch {
      setLiveConversations([]);
    }

    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, [userId]);

  const conversations = useMemo(() => {
    const items = liveConversations.length > 0
      ? liveConversations
      : fallbackConversations.map((item) => ({
          ...item,
          unreadCountCustomer: item.unreadCountCustomer ?? item.unread ?? 0,
          unreadCountVendor: item.unreadCountVendor ?? 0,
          participantIds: item.participantIds ?? [],
        }));

    return [...items].sort((left, right) => {
      const leftOrder = Number(left.lastMessageAt?.seconds ?? left.updatedAt?.seconds ?? 0);
      const rightOrder = Number(right.lastMessageAt?.seconds ?? right.updatedAt?.seconds ?? 0);
      return rightOrder - leftOrder;
    });
  }, [fallbackConversations, liveConversations]);

  const unreadKey = role === 'vendor' ? 'unreadCountVendor' : 'unreadCountCustomer';

  return (
    <SafeAreaView style={styles.scaffold}>
      <View style={styles.header}>
        <Text style={styles.title}>Messages</Text>
      </View>
      <FlatList
        data={conversations}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <Pressable style={styles.row} onPress={() => router.push(`/messaging/${item.id}`)}>
            <View style={styles.iconBox}>
              <Ionicons name="chatbubble-ellipses-outline" size={16} color={Colors.gold} />
            </View>
            <View style={styles.body}>
              <Text style={styles.shopName}>{item.tailorName}</Text>
              <Text style={styles.preview} numberOfLines={1}>
                {item.lastMessage}
              </Text>
            </View>
            <View style={styles.meta}>
              <Text style={styles.time}>{item.lastMessageAtLabel ?? item.updatedAtLabel ?? item.time ?? ''}</Text>
              {(item[unreadKey] ?? 0) > 0 ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {item[unreadKey] > 99 ? '99+' : String(item[unreadKey])}
                  </Text>
                </View>
              ) : null}
            </View>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scaffold: {
    flex: 1,
    backgroundColor: Colors.cream,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
  },
  title: {
    color: Colors.ink,
    fontFamily: Typography.display,
    fontSize: 22,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  row: {
    backgroundColor: Colors.white,
    borderRadius: 10,
    borderWidth: 0.5,
    borderColor: Colors.goldBorder,
    padding: 12,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: Colors.goldPale,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
  },
  shopName: {
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
    fontSize: 14,
  },
  preview: {
    marginTop: 2,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 12,
  },
  meta: {
    alignItems: 'flex-end',
    gap: 6,
  },
  time: {
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 10,
  },
  badge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: Colors.white,
    fontFamily: Typography.bodyMedium,
    fontSize: 10,
  },
});

export default MessagingListScreen;
