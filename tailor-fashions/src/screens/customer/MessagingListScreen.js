import { useRouter } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { UserAvatar } from '@/src/components/chat/UserAvatar';
import { listenToChatConversations } from '@/src/services/chat.service';
import { useCustomerStore } from '@/src/store/customerStore';
import { useAuthStore } from '@/src/stores/auth-store';
import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';
import { Ionicons } from '@expo/vector-icons';

function formatTime(value) {
  if (!value) return '';

  if (typeof value?.toDate === 'function') {
    return value.toDate().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  const date = value?.seconds
    ? new Date(value.seconds * 1000)
    : new Date(value);

  if (!date || Number.isNaN(date.getTime())) {
    return '';
  }

  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getConversationTimestamp(item) {
  return (
    item?.lastMessageAt?.seconds ??
    item?.lastMessageAt?.toDate?.()?.getTime?.() / 1000 ??
    item?.updatedAt?.seconds ??
    item?.updatedAt?.toDate?.()?.getTime?.() / 1000 ??
    0
  );
}

const ConversationCard = memo(function ConversationCard({
  item,
  unreadKey,
  onPress,
}) {
  const unreadCount = item[unreadKey] > 0 ? item[unreadKey] : 0;
  const hasUnread = unreadCount > 0;
  const previewText =
    item.lastMessage ||
    'Tap to start the conversation';

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        hasUnread && styles.cardUnread,
        pressed && styles.cardPressed,
      ]}>
      <View style={styles.avatarShell}>
        <UserAvatar
          uri={item.avatarUri}
          name={item.avatarName}
          size={54}
          backgroundColor={Colors.goldPale}
          borderColor={Colors.goldBorder}
          textColor={Colors.gold}
        />
        {hasUnread ? <View style={styles.unreadRing} /> : null}
      </View>

      <View style={styles.cardBody}>
        <View style={styles.topRow}>
          <Text style={styles.name} numberOfLines={1}>
            {item.avatarName}
          </Text>
          <Text style={[styles.time, hasUnread && styles.timeUnread]}>
            {formatTime(item.lastMessageAt ?? item.updatedAt)}
          </Text>
        </View>

        <View style={styles.bottomRow}>
          <Text
            style={[styles.message, hasUnread && styles.messageUnread]}
            numberOfLines={2}>
            {previewText}
          </Text>

          {hasUnread ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                {unreadCount > 99 ? '99+' : unreadCount}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
});

export function MessagingListScreen() {
  const router = useRouter();

  // Local mock data from store for preview / development only.
  // Firebase live conversations are the primary data source.
  const dummyConversations = useCustomerStore((s) => s.conversations);
  const tailors = useCustomerStore((s) => s.featuredTailors);

  const userId = useAuthStore((s) => s.firebaseUid ?? s.profile?.uid);
  const role = useAuthStore((s) => s.role ?? s.profile?.role ?? 'customer');

  const [live, setLive] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    if (!userId) {
      setLive([]);
      setIsLoading(false);
      return undefined;
    }

    setIsLoading(true);
    const unsub = listenToChatConversations(userId, (items) => {
      setLive(items);
      setIsLoading(false);
    });

    return () => unsub?.();
  }, [userId]);

  const unreadKey = role === 'vendor' ? 'unreadCountVendor' : 'unreadCountCustomer';

  const conversations = useMemo(() => {
    const base = userId ? live : dummyConversations;

    return base
      .map((item) => ({
        ...item,
        unreadCountCustomer: item.unreadCountCustomer ?? item.unread ?? 0,
      }))
      .sort((a, b) => getConversationTimestamp(b) - getConversationTimestamp(a));
  }, [dummyConversations, live, userId]);

  const enriched = useMemo(() => {
    return conversations.map((item) => {
      const tailor = tailors.find(
        (x) => x.id === item.vendorId || x.id === item.tailorId,
      );

      return {
        ...item,
        avatarUri: tailor?.avatarImage || tailor?.coverImage || item.avatarUri || null,
        avatarName: tailor?.shopName || item.tailorName || 'Conversation',
      };
    });
  }, [conversations, tailors]);

  const filtered = useMemo(() => {
    if (filter === 'unread') {
      return enriched.filter((item) => (item[unreadKey] ?? 0) > 0);
    }
    return enriched;
  }, [enriched, filter, unreadKey]);

  const totalUnread = useMemo(
    () =>
      enriched.reduce(
        (sum, item) => sum + (item[unreadKey] ?? 0),
        0,
      ),
    [enriched, unreadKey],
  );

  const renderItem = useCallback(
    ({ item }) => (
      <ConversationCard
        item={item}
        unreadKey={unreadKey}
        onPress={() => router.push(`/messaging/${item.id}`)}
      />
    ),
    [router, unreadKey],
  );

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>Inbox</Text>
            <Text style={styles.title}>Messages</Text>
            <Text style={styles.subtitle}>
              Private conversations with tailors and customers
            </Text>
          </View>

          <View style={styles.headerStats}>
            <Text style={styles.statsValue}>{totalUnread}</Text>
            <Text style={styles.statsLabel}>Unread</Text>
          </View>
        </View>

        <View style={styles.searchShell}>
          <Ionicons name="search" size={16} color={Colors.muted} />
          <TextInput
            value=""
            editable={false}
            placeholder="Search chats"
            placeholderTextColor={Colors.muted}
            style={styles.searchInput}
          />
        </View>

        <View style={styles.tabs}>
          <Pressable
            onPress={() => setFilter('all')}
            style={[
              styles.tab,
              filter === 'all' && styles.tabActive,
            ]}>
            <Text
              style={[
                styles.tabText,
                filter === 'all' && styles.tabTextActive,
              ]}>
              All
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setFilter('unread')}
            style={[
              styles.tab,
              filter === 'unread' && styles.tabActive,
            ]}>
            <Text
              style={[
                styles.tabText,
                filter === 'unread' && styles.tabTextActive,
              ]}>
              Unread
            </Text>
          </Pressable>
        </View>
      </View>

      {isLoading ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color={Colors.gold} />
          <Text style={styles.loaderTitle}>Loading messages</Text>
          <Text style={styles.loaderSubtitle}>
            Fetching your conversations from Firebase.
          </Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}>
                <Ionicons name="chatbubble-ellipses-outline" size={22} color={Colors.gold} />
              </View>
              <Text style={styles.emptyTitle}>
                No messages yet
              </Text>
              <Text style={styles.emptyText}>
                Start a chat from an order or tailor profile and the conversation will appear here.
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.cream,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 14,
    backgroundColor: Colors.ink,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    shadowColor: Colors.ink,
    shadowOpacity: 0.12,
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 20,
    elevation: 4,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  headerCopy: {
    flex: 1,
  },
  eyebrow: {
    color: Colors.goldLight,
    fontFamily: Typography.bodyMedium,
    fontSize: 10,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  title: {
    marginTop: 2,
    color: Colors.white,
    fontFamily: Typography.display,
    fontSize: 28,
  },
  subtitle: {
    marginTop: 4,
    color: 'rgba(255,255,255,0.72)',
    fontFamily: Typography.body,
    fontSize: 12,
    lineHeight: 17,
  },
  headerStats: {
    minWidth: 62,
    borderRadius: 18,
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  statsValue: {
    color: Colors.white,
    fontFamily: Typography.display,
    fontSize: 18,
  },
  statsLabel: {
    marginTop: 2,
    color: 'rgba(255,255,255,0.72)',
    fontFamily: Typography.bodyMedium,
    fontSize: 10,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  searchShell: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    height: 46,
    borderRadius: 999,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
  },
  searchInput: {
    flex: 1,
    color: Colors.ink,
    fontFamily: Typography.body,
    fontSize: 13,
  },
  tabs: {
    marginTop: 12,
    flexDirection: 'row',
    gap: 8,
  },
  tab: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  tabActive: {
    backgroundColor: Colors.goldPale,
    borderColor: Colors.goldBorder,
  },
  tabText: {
    color: 'rgba(255,255,255,0.78)',
    fontFamily: Typography.bodyMedium,
    fontSize: 11,
  },
  tabTextActive: {
    color: Colors.gold,
  },
  list: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 28,
  },
  separator: {
    height: 12,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 22,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
    shadowColor: Colors.ink,
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 5 },
    shadowRadius: 12,
    elevation: 1,
  },
  cardUnread: {
    backgroundColor: '#FFFCF7',
    borderColor: 'rgba(201,151,58,0.45)',
  },
  cardPressed: {
    transform: [{ scale: 0.99 }],
    opacity: 0.94,
  },
  avatarShell: {
    position: 'relative',
  },
  unreadRing: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.gold,
    borderWidth: 2,
    borderColor: Colors.white,
  },
  cardBody: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  name: {
    flex: 1,
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
    fontSize: 15,
  },
  time: {
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 11,
  },
  timeUnread: {
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
  },
  bottomRow: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  message: {
    flex: 1,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 12,
    lineHeight: 17,
  },
  messageUnread: {
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
  },
  badge: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.gold,
  },
  badgeText: {
    color: Colors.white,
    fontFamily: Typography.bodyMedium,
    fontSize: 10,
  },
  emptyState: {
    marginTop: 28,
    paddingVertical: 32,
    paddingHorizontal: 20,
    borderRadius: 24,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
    alignItems: 'center',
    shadowColor: Colors.ink,
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 16,
    elevation: 2,
  },
  emptyIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: Colors.goldPale,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    marginTop: 12,
    color: Colors.ink,
    fontFamily: Typography.display,
    fontSize: 16,
  },
  emptyText: {
    marginTop: 6,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
  },  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  loaderTitle: {
    marginTop: 16,
    fontSize: 18,
    color: Colors.ink,
    fontFamily: Typography.display,
  },
  loaderSubtitle: {
    marginTop: 6,
    fontSize: 13,
    color: Colors.muted,
    fontFamily: Typography.body,
    textAlign: 'center',
    lineHeight: 18,
  },});

export default MessagingListScreen;
