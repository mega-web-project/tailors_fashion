import { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';
import { useCustomerStore } from '@/src/store/customerStore';
import { useAuthStore } from '@/src/stores/auth-store';
import {
  getTailorChatConversationId,
  listenToChatMessages,
  markConversationRead,
  seedChatConversation,
  sendChatMessage,
} from '@/src/services/chat.service';

export function MessagingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const fallbackConversations = useCustomerStore((state) => state.conversations);
  const fallbackMessagesByOrderId = useCustomerStore((state) => state.messagesByOrderId);
  const featuredTailors = useCustomerStore((state) => state.featuredTailors);
  const setConversationMessages = useCustomerStore((state) => state.setConversationMessages);
  const userId = useAuthStore((state) => state.firebaseUid ?? state.profile?.uid);
  const userRole = useAuthStore((state) => state.role ?? state.profile?.role ?? 'customer');
  const currentProfile = useAuthStore((state) => state.profile);
  const [message, setMessage] = useState('');
  const [attachment, setAttachment] = useState(null);
  const [liveMessages, setLiveMessages] = useState([]);

  const routeOrderId = Array.isArray(params.orderId) ? params.orderId[0] : params.orderId;
  const routeTailorId = Array.isArray(params.tailorId) ? params.tailorId[0] : params.tailorId;
  const routeThreadType = Array.isArray(params.threadType) ? params.threadType[0] : params.threadType;

  const conversation = useMemo(() => {
    const matchedConversation = fallbackConversations.find((item) => item.id === routeOrderId);
    if (matchedConversation) {
      return matchedConversation;
    }

    if (routeThreadType === 'tailor' && routeTailorId) {
      const tailor = featuredTailors.find((item) => item.id === routeTailorId);
      if (!tailor) {
        return null;
      }

      return {
        id: getTailorChatConversationId(tailor.id),
        orderId: tailor.id,
        orderNumber: 'Direct chat',
        tailorName: tailor.shopName,
        dressTitle: 'Tailor consultation',
        customerId: currentProfile?.uid || userId || '',
        vendorId: tailor.id,
        tailorId: tailor.id,
        threadType: 'tailor',
        threadLabel: 'Tailor chat',
        lastMessage: 'Send a message to start the conversation.',
        unreadCountCustomer: 0,
        unreadCountVendor: 0,
        time: 'Now',
      };
    }

    return fallbackConversations[0] || null;
  }, [currentProfile?.uid, fallbackConversations, featuredTailors, routeOrderId, routeTailorId, routeThreadType, userId]);

  const conversationId = conversation ? conversation.id : null;
  const messages = liveMessages.length > 0 ? liveMessages : (conversation ? fallbackMessagesByOrderId[conversation.id] || [] : []);
  const isTailorThread = conversation?.threadType === 'tailor';

  useEffect(() => {
    if (!conversationId) {
      setLiveMessages([]);
      return undefined;
    }

    if (userId && conversation) {
      const vendorId = conversation.tailorId || conversation.vendorId || `vendor_${conversation.orderNumber}`;
      const customerId =
        conversation.customerId || currentProfile?.uid || userId || '';
      void seedChatConversation({
        conversationId,
        orderId: conversation.id,
        orderNumber: isTailorThread ? 'Direct chat' : conversation.orderNumber,
        tailorName: conversation.tailorName,
        dressTitle: isTailorThread ? 'Tailor consultation' : conversation.dressTitle,
        customerId: userRole === 'customer' ? userId : customerId,
        vendorId,
        threadType: conversation.threadType,
        threadLabel: conversation.threadLabel,
      });
    }

    let unsubscribe = null;
    try {
      unsubscribe = listenToChatMessages(conversationId, (items) => {
        setLiveMessages(items);
        setConversationMessages(
          conversation?.id ?? conversationId,
          items.map((item) => ({
            id: item.id,
            sender: item.senderRole,
            senderId: item.senderId,
            text: item.text,
            imageUri: item.imageUri ?? null,
            createdAt: item.createdAtLabel ?? '',
          })),
        );
      });
    } catch {
      setLiveMessages([]);
    }

    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, [conversation, conversationId, currentProfile?.uid, isTailorThread, setConversationMessages, userId, userRole]);

  useEffect(() => {
    if (!conversationId || !userRole) {
      return undefined;
    }

    void markConversationRead(conversationId, userRole === 'vendor' ? 'vendor' : 'customer');
    return undefined;
  }, [conversationId, userRole]);

  const pickAttachment = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]?.uri) {
      setAttachment(result.assets[0].uri);
    }
  };

  const handleSend = async () => {
    if (!conversation || !conversationId || !userId || (!message.trim() && !attachment)) {
      return;
    }

    const senderRole = userRole === 'vendor' ? 'vendor' : 'customer';
    const customerId =
      senderRole === 'customer'
        ? currentProfile?.uid || userId
        : conversation.customerId || currentProfile?.uid || userId;
    const vendorId =
      senderRole === 'vendor'
        ? currentProfile?.uid || userId
        : conversation.tailorId || conversation.vendorId || `vendor_${conversation.orderNumber}`;

    await sendChatMessage({
      conversationId,
      orderId: conversation.id,
      orderNumber: isTailorThread ? 'Direct chat' : conversation.orderNumber,
      tailorName: conversation.tailorName,
      dressTitle: isTailorThread ? 'Tailor consultation' : conversation.dressTitle,
      customerId,
      vendorId,
      senderId: userId,
      senderRole,
      text: message.trim(),
      imageUri: attachment,
    });

    setMessage('');
    setAttachment(null);
  };

  if (!conversation) {
    return (
      <SafeAreaView style={styles.scaffold}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="chevron-back" size={18} color={Colors.ink} />
          </Pressable>
          <Text style={styles.shopName}>Messages</Text>
        </View>
        <View style={styles.emptyState}>
          <View style={styles.emptyIcon}>
            <Ionicons name="chatbubble-ellipses-outline" size={24} color={Colors.gold} />
          </View>
          <Text style={styles.emptyTitle}>No conversations yet</Text>
          <Text style={styles.emptySubtitle}>
            Start a chat from an order or dress detail page.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const composerTitle = isTailorThread
    ? `Chat with ${conversation.tailorName}`
    : userRole === 'vendor'
      ? 'Tailor reply composer'
      : 'Customer reply composer';
  const composerHint = isTailorThread
    ? 'Ask about measurements, styles, or a custom order.'
    : userRole === 'vendor'
      ? 'Reply as the tailor on this order.'
      : 'Reply as the customer on this order.';
  const headerChipLabel = isTailorThread ? 'Tailor chat' : `Order #${conversation.orderNumber}`;

  return (
    <SafeAreaView style={styles.scaffold}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="chevron-back" size={18} color={Colors.ink} />
        </Pressable>
        <View style={styles.headerBody}>
          <Text style={styles.shopName}>{conversation.tailorName}</Text>
          <View style={[styles.orderChip, isTailorThread && styles.tailorChip]}>
            <Text style={[styles.orderChipText, isTailorThread && styles.tailorChipText]}>
              {headerChipLabel}
            </Text>
          </View>
        </View>
      </View>

      <FlatList
        inverted
        data={[...messages].reverse()}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => <MessageBubble message={item} />}
        ListEmptyComponent={
          <View style={styles.emptyChat}>
            <Text style={styles.emptyTitle}>Say hello</Text>
            <Text style={styles.emptySubtitle}>Ask for an update or share your style notes.</Text>
          </View>
        }
      />

      {attachment ? (
        <View style={styles.attachmentPreviewWrap}>
          <Image source={{ uri: attachment }} style={styles.preview} />
          <Pressable onPress={() => setAttachment(null)} style={styles.removePreviewButton}>
            <Ionicons name="close" size={16} color={Colors.white} />
          </Pressable>
        </View>
      ) : null}

      <View style={styles.composerShell}>
        <View style={styles.composerHeader}>
          <Text style={styles.composerLabel}>{composerTitle}</Text>
          <Text style={styles.composerHint}>{composerHint}</Text>
        </View>

        <View style={styles.inputBar}>
          <Pressable onPress={pickAttachment} style={styles.attachButton}>
            <Ionicons name="attach" size={22} color={Colors.gold} />
          </Pressable>
          <TextInput
            value={message}
            onChangeText={setMessage}
            placeholder="Write a message..."
            placeholderTextColor={Colors.muted}
            multiline
            style={styles.input}
          />
          <Pressable
            onPress={handleSend}
            style={[styles.sendButton, !message.trim() && !attachment ? styles.sendButtonDisabled : null]}
            disabled={!message.trim() && !attachment}>
            <Ionicons name="send" size={18} color={Colors.white} />
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

function MessageBubble({ message }) {
  const isCustomer = message.sender === 'customer' || message.senderRole === 'customer';

  return (
    <View style={[styles.bubbleRow, isCustomer ? styles.right : styles.left]}>
      <View style={[styles.bubble, isCustomer ? styles.customerBubble : styles.tailorBubble]}>
        {message.text ? (
          <Text style={[styles.bubbleText, isCustomer ? styles.customerText : styles.tailorText]}>
            {message.text}
          </Text>
        ) : null}
        {message.imageUri ? <Image source={{ uri: message.imageUri }} style={styles.bubbleImage} /> : null}
        <Text style={[styles.timestamp, isCustomer ? styles.customerTimestamp : styles.tailorTimestamp]}>
          {message.createdAt || message.createdAtLabel}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scaffold: {
    flex: 1,
    backgroundColor: Colors.cream,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerBody: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  shopName: {
    color: Colors.ink,
    fontFamily: Typography.display,
    fontSize: 16,
    flex: 1,
  },
  orderChip: {
    backgroundColor: Colors.goldPale,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  tailorChip: {
    backgroundColor: Colors.ink,
  },
  orderChipText: {
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
    fontSize: 10,
  },
  tailorChipText: {
    color: Colors.white,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 160,
  },
  bubbleRow: {
    marginBottom: 10,
    flexDirection: 'row',
  },
  right: {
    justifyContent: 'flex-end',
  },
  left: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '75%',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  customerBubble: {
    backgroundColor: Colors.gold,
    borderBottomRightRadius: 12,
  },
  tailorBubble: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
    borderBottomLeftRadius: 12,
  },
  bubbleText: {
    fontFamily: Typography.body,
    fontSize: 13,
    lineHeight: 19,
  },
  customerText: {
    color: Colors.white,
  },
  tailorText: {
    color: Colors.ink,
  },
  timestamp: {
    marginTop: 4,
    fontFamily: Typography.body,
    fontSize: 10,
  },
  customerTimestamp: {
    color: 'rgba(255,255,255,0.6)',
    textAlign: 'right',
  },
  tailorTimestamp: {
    color: Colors.muted,
  },
  composerShell: {
    borderTopWidth: 0.5,
    borderTopColor: Colors.goldBorder,
    backgroundColor: Colors.white,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 10,
  },
  composerHeader: {
    paddingHorizontal: 2,
    marginBottom: 8,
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
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
  },
  attachButton: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 100,
    backgroundColor: Colors.cream,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    color: Colors.ink,
    fontFamily: Typography.body,
    fontSize: 13,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 1,
  },
  sendButtonDisabled: {
    opacity: 0.45,
  },
  attachmentPreviewWrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 120,
    height: 92,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: Colors.creamDark,
  },
  preview: {
    width: '100%',
    height: '100%',
  },
  removePreviewButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubbleImage: {
    marginTop: 8,
    width: 180,
    height: 180,
    borderRadius: 12,
    backgroundColor: Colors.creamDark,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.goldPale,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyChat: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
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

export default MessagingScreen;
