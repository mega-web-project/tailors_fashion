import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { UserAvatar } from '@/src/components/chat/UserAvatar';
import {
  isTypingFresh,
  listenToChatConversation,
  listenToChatMessages,
  markConversationRead,
  markMessageRead,
  seedChatConversation,
  sendChatMessage,
  setConversationTyping,
} from '@/src/services/chat.service';
import {
  listenToUserProfile,
  updateUserPresence,
} from '@/src/services/firestore.service';
import { uploadVendorImage } from '@/src/services/tailor.service';
import { useVendorStore } from '@/src/store/tailorStore';
import { useAuthStore } from '@/src/stores/auth-store';
import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';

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

  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
}

function resolveAvatarUri(person) {
  if (!person) return null;
  return (
    person.photoURL ||
    person.avatarImage ||
    person.avatarUrl ||
    person.coverImage ||
    null
  );
}

function formatPresence(profile) {
  const presence = profile?.chatPresence || {};
  const isOnline = Boolean(profile?.isOnline ?? presence.isOnline);

  if (isOnline) {
    return { label: 'Online', tone: 'live' };
  }

  const lastSeen = profile?.lastSeenAt ?? presence.lastSeenAt;
  if (lastSeen) {
    const parsed = new Date(lastSeen);
    if (!Number.isNaN(parsed.getTime())) {
      const diff = Date.now() - parsed.getTime();
      if (diff < 60_000) {
        return { label: 'Active now', tone: 'live' };
      }
      if (diff < 60 * 60_000) {
        return {
          label: `${Math.max(1, Math.round(diff / 60_000))}m ago`,
          tone: 'idle',
        };
      }
    }
  }

  return { label: 'Offline', tone: 'idle' };
}

export function MessagingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const authUid = useAuthStore((state) => state.firebaseUid ?? state.profile?.uid);
  const authProfile = useAuthStore((state) => state.profile);
  const orders = useVendorStore((state) => state.orders);

  const [message, setMessage] = useState('');
  const [attachment, setAttachment] = useState('');
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);
  const [peerProfile, setPeerProfile] = useState(null);
  const [conversationMeta, setConversationMeta] = useState(null);
  const typingTimerRef = useRef(null);

  const orderId = Array.isArray(params.orderId) ? params.orderId[0] : params.orderId;
  const order = useMemo(() => orders.find((item) => item.id === orderId) || null, [orderId, orders]);
  const customer = order?.customer || null;
  const customerName = customer?.name || order?.customerName || 'Customer';
  const customerAvatarUri = order?.customerPhotoURL || customer?.photoURL || customer?.avatarImage || customer?.avatarUrl || null;
  const tailorAvatarUri = resolveAvatarUri(authProfile);
  const tailorName = authProfile?.fullName || authProfile?.displayName || authProfile?.name || 'You';
  const peerUserId = order?.customerId || customer?.uid || null;
  const presence = formatPresence(peerProfile);
  const isPeerTyping = isTypingFresh(conversationMeta, authUid);
  const conversationId = orderId;
  const headerChipLabel = `Order #${String(order?.orderNumber || order?.id || '').slice(0, 5)}`;
  const chatStatusLabel = isPeerTyping ? `${customerName} is typing...` : presence.label;
  const chatSubtitle = order?.dressTitle || 'Order chat';

  useEffect(() => {
    if (!conversationId) {
      setMessages([]);
      return undefined;
    }

    if (authUid && peerUserId) {
      void seedChatConversation({
        conversationId,
        orderId,
        orderNumber: String(order.orderNumber || order.id).slice(0, 6),
        tailorName,
        dressTitle: order.dressTitle || 'Order chat',
        customerId: peerUserId,
        vendorId: authUid,
        threadType: 'order',
        threadLabel: 'Order chat',
      });
    }

    const unsubscribe = listenToChatMessages(conversationId, (items) => {
      setMessages(items);
    });

    return () => unsubscribe?.();
  }, [authUid, conversationId, order, orderId, peerUserId, tailorName]);

  useEffect(() => {
    if (!conversationId || !authUid) {
      return undefined;
    }

    void markConversationRead(conversationId, 'vendor');
    return undefined;
  }, [authUid, conversationId]);

  useEffect(() => {
    if (!conversationId) {
      setConversationMeta(null);
      return undefined;
    }

    const unsubscribe = listenToChatConversation(conversationId, (item) => {
      setConversationMeta(item);
    });

    return () => unsubscribe?.();
  }, [conversationId]);

  useEffect(() => {
    if (!peerUserId) {
      setPeerProfile(null);
      return undefined;
    }

    const unsubscribe = listenToUserProfile(peerUserId, (profile) => {
      setPeerProfile(profile);
    });

    return () => unsubscribe?.();
  }, [peerUserId]);

  useEffect(() => {
    if (!authUid) {
      return undefined;
    }

    let mounted = true;
    const syncPresence = (isActive) => {
      if (!mounted) return;
      void updateUserPresence(authUid, { isOnline: isActive });
    };

    syncPresence(true);
    const subscription = AppState.addEventListener('change', (state) => {
      syncPresence(state === 'active');
    });

    return () => {
      mounted = false;
      subscription.remove();
      syncPresence(false);
    };
  }, [authUid]);

  useEffect(() => {
    if (!conversationId || !authUid) {
      return undefined;
    }

    const typingValue = message.trim().length > 0;
    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }

    if (!typingValue) {
      void setConversationTyping(conversationId, authUid, false);
      return undefined;
    }

    typingTimerRef.current = setTimeout(() => {
      void setConversationTyping(conversationId, authUid, true);
    }, 240);

    return () => {
      if (typingTimerRef.current) {
        clearTimeout(typingTimerRef.current);
        typingTimerRef.current = null;
      }
    };
  }, [authUid, conversationId, message]);

  useEffect(() => {
    if (!conversationId || !authUid) {
      return undefined;
    }

    const unreadIncoming = messages.filter(
      (item) =>
        item.senderId !== authUid &&
        !(Array.isArray(item.readBy) && item.readBy.includes(authUid)) &&
        item.id,
    );

    unreadIncoming.forEach((item) => {
      void markMessageRead(conversationId, item.id, authUid);
    });

    return undefined;
  }, [authUid, conversationId, messages]);

  useEffect(() => {
    return () => {
      if (conversationId && authUid) {
        void setConversationTyping(conversationId, authUid, false);
      }
    };
  }, [authUid, conversationId]);

  const pickAttachment = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
    });

    if (!result.canceled && result.assets?.[0]?.uri) {
      setAttachment(result.assets[0].uri);
    }
  };

  const handleSend = async () => {
    if (!authUid || !conversationId || !orderId || (!message.trim() && !attachment)) {
      return;
    }

    try {
      setSending(true);
      let imageUrl = attachment;
      if (attachment) {
        imageUrl = await uploadVendorImage(attachment, `messages/${orderId}/${Date.now()}.jpg`);
      }

      await sendChatMessage({
        conversationId,
        orderId,
        orderNumber: String(order.orderNumber || order.id).slice(0, 6),
        tailorName,
        dressTitle: order.dressTitle || 'Order chat',
        customerId: peerUserId || '',
        vendorId: authUid,
        senderId: authUid,
        senderRole: 'vendor',
        text: message.trim(),
        imageUri: imageUrl || null,
      });
      setMessage('');
      setAttachment('');
      void setConversationTyping(conversationId, authUid, false);
    } catch (_err) {
      console.error('[MessagingScreen] Failed to send message', {
        orderId,
        authUid,
        hasAttachment: Boolean(attachment),
        error: _err,
      });
    } finally {
      setSending(false);
    }
  };

  if (!order) {
    return (
      <SafeAreaView style={styles.scaffold}>
        <View style={styles.emptyState}>
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconWrap}>
              <Ionicons name="chatbubble-ellipses-outline" size={24} color={Colors.gold} />
            </View>
            <Text style={styles.emptyTitle}>No conversation selected</Text>
            <Text style={styles.emptyBody}>Open an order thread to continue the conversation.</Text>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.scaffold}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 80}>
        <View style={styles.header}>
          <Pressable onPress={() => router.push('/tailor-messaging')}>
            <Ionicons name="chevron-back" size={24} color="#111" />
          </Pressable>

          <UserAvatar uri={customerAvatarUri} name={customerName} size={34} />

          <View style={styles.headerText}>
            <Text style={styles.title} numberOfLines={1}>
              {customerName}
            </Text>
            <Text style={styles.subtitle} numberOfLines={1}>
              {chatSubtitle}
            </Text>
            <View style={styles.headerTags}>
              <View style={styles.orderChip}>
                <Ionicons name="receipt-outline" size={10} color={Colors.gold} />
                <Text style={styles.orderChipText}>{headerChipLabel}</Text>
              </View>
            </View>
          </View>

          <Ionicons name="call-outline" size={22} color="#111" />
        </View>

        <FlatList
          inverted
          data={[...messages].reverse()}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <View style={styles.emptyChatCard}>
              <View style={styles.emptyIconWrap}>
                <Ionicons name="sparkles-outline" size={22} color={Colors.gold} />
              </View>
              <Text style={styles.emptyChatTitle}>Start the conversation</Text>
              <Text style={styles.emptyChatText}>Ask about measurements or share a progress update.</Text>
            </View>
          }
          renderItem={({ item }) => {
            const isTailor = item.senderId === authUid || item.senderRole === 'vendor';
            const avatarUri = isTailor ? tailorAvatarUri : customerAvatarUri;
            const avatarName = isTailor ? tailorName : customerName;
            const isRead = isTailor && Array.isArray(item.readBy) && item.readBy.includes(peerUserId);

            return (
              <View style={[styles.messageRow, isTailor ? styles.rightRow : styles.leftRow]}>
                {!isTailor ? <UserAvatar uri={avatarUri} name={avatarName} size={32} /> : null}

                <View style={[styles.messageBubble, isTailor ? styles.tailorBubble : styles.customerBubble]}>
                  {item.text ? (
                    <Text style={[styles.messageText, isTailor ? styles.tailorText : styles.customerText]}>
                      {item.text}
                    </Text>
                  ) : null}

                  {item.imageUri ? (
                    <Image
                      source={{ uri: item.imageUri }}
                      style={styles.chatImage}
                      contentFit="cover"
                    />
                  ) : null}

                  <View style={styles.metaRow}>
                    <Text style={[styles.timeText, isTailor ? styles.tailorTimeText : styles.customerTimeText]}>
                      {formatTime(item.timestamp)}
                    </Text>

                    {isTailor ? (
                      <Text style={[styles.readReceipt, isRead ? styles.readReceiptSeen : styles.readReceiptPending]}>
                        {isRead ? 'Seen' : 'Sent'}
                      </Text>
                    ) : null}
                  </View>
                </View>

                {isTailor ? <UserAvatar uri={avatarUri} name={avatarName} size={32} /> : null}
              </View>
            );
          }}
        />

        {isPeerTyping ? (
          <View style={styles.typingBanner}>
            <View style={styles.typingPulse} />
            <Text style={styles.typingText}>{chatStatusLabel}</Text>
          </View>
        ) : null}

        {attachment ? (
          <View style={styles.previewContainer}>
            <Image
              source={{ uri: attachment }}
              style={styles.previewImage}
              contentFit="cover"
            />
            <Pressable style={styles.removePreview} onPress={() => setAttachment('')}>
              <Ionicons name="close" size={16} color={Colors.white} />
            </Pressable>
          </View>
        ) : null}

        <View style={styles.inputShell}>
          <View style={styles.composerMeta}>
            <Text style={styles.composerLabel}>Quick reply</Text>
            <Text style={styles.composerHint}>Send a note, measurement, or image in one clean thread.</Text>
          </View>

          <View style={styles.inputBar}>
            <Pressable onPress={pickAttachment}>
              <Ionicons name="image-outline" size={22} color={Colors.muted} />
            </Pressable>

            <TextInput
              value={message}
              onChangeText={setMessage}
              placeholder="Message..."
              placeholderTextColor={Colors.muted}
              multiline
              style={styles.input}
            />

            <Pressable
              onPress={handleSend}
              disabled={sending || (!message.trim() && !attachment)}
              style={styles.send}>
              <Ionicons name="send" color="#fff" size={16} />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scaffold: {
    flex: 1,
    backgroundColor: '#ECE5DD',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  emptyCard: {
    width: '100%',
    maxWidth: 360,
    paddingVertical: 28,
    paddingHorizontal: 22,
    borderRadius: 28,
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
    shadowColor: Colors.ink,
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 20,
    elevation: 4,
  },
  emptyIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.goldPale,
  },
  emptyTitle: {
    marginTop: 12,
    color: Colors.ink,
    fontFamily: Typography.display,
    fontSize: 16,
  },
  emptyBody: {
    marginTop: 6,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 0.5,
    borderColor: '#eee',
  },
  headerText: {
    flex: 1,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  headerCopy: {
    flex: 1,
    gap: 3,
  },
  eyebrow: {
    color: Colors.goldLight,
    fontFamily: Typography.bodyMedium,
    fontSize: 10,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  headerName: {
    color: Colors.white,
    fontSize: 19,
    fontFamily: Typography.display,
  },
  headerSub: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 11,
    fontFamily: Typography.body,
  },
  headerAvatarShell: {
    padding: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  headerTags: {
    marginTop: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  orderChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: Colors.goldPale,
  },
  orderChipText: {
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
    fontSize: 10,
  },
  secureChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  secureChipText: {
    color: Colors.white,
    fontFamily: Typography.bodyMedium,
    fontSize: 10,
  },
  presenceChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  presenceChipLive: {
    backgroundColor: 'rgba(64, 197, 97, 0.18)',
  },
  presenceDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.45)',
  },
  presenceDotLive: {
    backgroundColor: '#69f0ae',
  },
  presenceText: {
    color: 'rgba(255,255,255,0.82)',
    fontFamily: Typography.bodyMedium,
    fontSize: 10,
  },
  presenceTextLive: {
    color: Colors.white,
  },
  list: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 24,
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 12,
    gap: 8,
  },
  leftRow: {
    justifyContent: 'flex-start',
  },
  rightRow: {
    justifyContent: 'flex-end',
  },
  messageBubble: {
    maxWidth: '78%',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 20,
  },
  tailorBubble: {
    backgroundColor: Colors.gold,
    borderBottomRightRadius: 6,
    shadowColor: Colors.gold,
    shadowOpacity: 0.12,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 10,
    elevation: 2,
  },
  customerBubble: {
    backgroundColor: Colors.white,
    borderBottomLeftRadius: 6,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
    shadowColor: Colors.ink,
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
    elevation: 1,
  },
  messageText: {
    fontFamily: Typography.body,
    fontSize: 14,
    lineHeight: 20,
  },
  tailorText: {
    color: Colors.white,
  },
  customerText: {
    color: Colors.ink,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  timeText: {
    fontSize: 11,
  },
  tailorTimeText: {
    color: 'rgba(255,255,255,0.75)',
  },
  customerTimeText: {
    color: Colors.muted,
  },
  readReceipt: {
    fontFamily: Typography.bodyMedium,
    fontSize: 9,
  },
  readReceiptSeen: {
    color: Colors.goldLight,
  },
  readReceiptPending: {
    color: Colors.muted,
  },
  chatImage: {
    width: 220,
    height: 200,
    borderRadius: 14,
    marginTop: 8,
    backgroundColor: Colors.creamDark,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    backgroundColor: '#fff',
    gap: 10,
  },
  send: {
    backgroundColor: '#075E54',
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  preview: {
    position: 'absolute',
    bottom: 80,
    left: 10,
    right: 10,
  },
  previewImg: {
    height: 160,
    borderRadius: 12,
  },
  close: {
    position: 'absolute',
    right: 10,
    top: 10,
  },
  inputShell: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    backgroundColor: '#fff',
    borderTopWidth: 0.5,
    borderColor: '#eee',
    gap: 10,
  },
  composerMeta: {
    marginBottom: 10,
  },
  composerLabel: {
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
    fontSize: 12,
  },
  composerHint: {
    marginTop: 2,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 11,
    lineHeight: 16,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
  },
  attachButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.goldPale,
  },
  input: {
    flex: 1,
    minHeight: 42,
    maxHeight: 120,
    paddingHorizontal: 16,
    paddingVertical: 10,
    color: Colors.ink,
    fontSize: 14,
    fontFamily: Typography.body,
    backgroundColor: Colors.cream,
    borderRadius: 22,
  },
  sendButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.gold,
  },
  disabledSend: {
    opacity: 0.45,
  },
  previewContainer: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 126,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: Colors.creamDark,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
    shadowColor: Colors.ink,
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 18,
    elevation: 3,
  },
  previewImage: {
    width: '100%',
    height: 160,
  },
  removePreview: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  emptyChatCard: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 28,
    paddingHorizontal: 20,
    borderRadius: 24,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
    shadowColor: Colors.ink,
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 16,
    elevation: 2,
  },
  emptyChatTitle: {
    marginTop: 12,
    color: Colors.ink,
    fontFamily: Typography.display,
    fontSize: 16,
  },
  emptyChatText: {
    marginTop: 6,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
  },
  typingBanner: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 126,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderWidth: 1,
    borderColor: Colors.goldBorder,
    shadowColor: Colors.ink,
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
    elevation: 2,
  },
  typingPulse: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.gold,
  },
  typingText: {
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
    fontSize: 11,
  },
});

export default MessagingScreen;
