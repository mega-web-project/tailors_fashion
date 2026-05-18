import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  FlatList,
  Image,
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
import { useCustomerStore } from '@/src/store/customerStore';
import { useAuthStore } from '@/src/stores/auth-store';
import { Typography } from '@/src/theme/typography';

import {
  listenToChatConversation,
  listenToChatMessages,
  seedChatConversation,
  sendChatMessage,
  setConversationTyping,
} from '@/src/services/chat.service';

/* ----------------------------- MESSAGE BUBBLE ----------------------------- */
function Bubble({ item, isMine }) {
  return (
    <View
      style={[
        styles.row,
        isMine ? styles.right : styles.left,
      ]}>
      {!isMine && (
        <UserAvatar uri={item.avatar} size={28} />
      )}

      <View
        style={[
          styles.bubble,
          isMine ? styles.mine : styles.theirs,
        ]}>
        {!!item.text && (
          <Text
            style={[
              styles.text,
              isMine && { color: '#fff' },
            ]}>
            {item.text}
          </Text>
        )}

        {!!item.imageUri && (
          <Image
            source={{ uri: item.imageUri }}
            style={styles.image}
          />
        )}

        <Text
          style={[
            styles.time,
            isMine && { color: 'rgba(255,255,255,0.7)' },
          ]}>
          {item.time}
        </Text>
      </View>
    </View>
  );
}

/* ----------------------------- MAIN SCREEN ----------------------------- */
export default function MessagingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const conversationId = Array.isArray(params?.orderId) ? params.orderId[0] : params?.orderId;
  const threadType = Array.isArray(params?.threadType) ? params.threadType[0] : params?.threadType;
  const tailorId = Array.isArray(params?.tailorId) ? params.tailorId[0] : params?.tailorId;

  const userId = useAuthStore((s) => s.firebaseUid ?? s.profile?.uid);
  const tailor = useCustomerStore((s) => (tailorId ? s.getTailorById(tailorId) : null));
  const order = useCustomerStore((s) => (threadType === 'tailor' ? null : s.getOrderById(conversationId)));
  const orderTailor = useCustomerStore((s) => (order?.tailorId ? s.getTailorById(order.tailorId) : null));

  const [messages, setMessages] = useState([]);
  const [conversation, setConversation] = useState(null);
  const [text, setText] = useState('');
  const [attachment, setAttachment] = useState(null);

  /* ----------------------------- REALTIME MESSAGES ----------------------------- */
  useEffect(() => {
    if (!conversationId) return;

    return listenToChatMessages(conversationId, setMessages);
  }, [conversationId]);

  useEffect(() => {
    if (!conversationId) return;

    return listenToChatConversation(conversationId, setConversation);
  }, [conversationId]);

  useEffect(() => {
    if (!conversationId || !userId) return;
    if (threadType !== 'tailor') return;
    if (!tailorId) return;

    void seedChatConversation({
      conversationId,
      orderId: conversationId,
      orderNumber: '',
      tailorName: tailor?.shopName || 'Tailor',
      dressTitle: `Message ${tailor?.shopName || 'tailor'}`,
      customerId: userId,
      vendorId: tailorId,
      threadType: 'tailor',
      threadLabel: 'Tailor chat',
    });
  }, [conversationId, userId, threadType, tailorId, tailor?.shopName]);

  /* ----------------------------- SEND MESSAGE ----------------------------- */
  const send = async () => {
    if (!conversationId || !userId || (!text.trim() && !attachment)) return;

    const resolvedTailorName =
      conversation?.tailorName || tailor?.shopName || order?.tailorName || 'Tailor';
    const resolvedDressTitle =
      conversation?.dressTitle || order?.dressTitle || `Chat with ${tailor?.shopName || 'tailor'}`;
    const resolvedOrderNumber =
      conversation?.orderNumber || order?.orderNumber || order?.id || '';
    const vendorId =
      threadType === 'tailor'
        ? tailorId || conversation?.vendorId || ''
        : conversation?.vendorId || order?.tailorId || '';
    const customerId = userId;

    if (!vendorId) {
      console.warn('[MessagingScreen] Missing vendorId, cannot send chat message.');
      return;
    }

    await sendChatMessage({
      conversationId,
      orderId: threadType === 'tailor' ? conversationId : order?.id || conversationId,
      orderNumber: resolvedOrderNumber,
      tailorName: resolvedTailorName,
      dressTitle: resolvedDressTitle,
      customerId,
      vendorId,
      senderId: userId,
      senderRole: 'customer',
      text: text.trim(),
      imageUri: attachment,
    });

    setText('');
    setAttachment(null);
    setConversationTyping(conversationId, userId, false);
  };

  /* ----------------------------- IMAGE PICK ----------------------------- */
  const pickImage = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });

    if (!res.canceled) {
      setAttachment(res.assets[0].uri);
    }
  };

  const displayName = conversation?.tailorName || tailor?.shopName || order?.tailorName || 'Tailor';
  const chatSubtitle =
    conversation?.dressTitle || order?.dressTitle || (threadType === 'tailor' ? 'Tailor chat' : 'Online');
  const recipientAvatarUri =
    tailor?.avatarImage ||
    tailor?.coverImage ||
    tailor?.logo ||
    tailor?.photoURL ||
    orderTailor?.avatarImage ||
    orderTailor?.coverImage ||
    orderTailor?.logo ||
    order?.tailorPhotoURL ||
    order?.tailorLogo ||
    order?.tailorImage ||
    order?.tailorAvatar ||
    null;

  /* ----------------------------- UI ----------------------------- */
  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom', 'left', 'right']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 80}>

        {/* HEADER (WhatsApp style) */}
        <View style={styles.header}>
          <Pressable onPress={() => router.push('/messages')}>
            <Ionicons name="chevron-back" size={24} />
          </Pressable>

          <UserAvatar uri={recipientAvatarUri} name={displayName} size={34} />

          <View style={{ flex: 1 }}>
            <Text style={styles.title} numberOfLines={1}>
              {displayName}
            </Text>

            <Text style={styles.subtitle} numberOfLines={1}>
              {chatSubtitle}
            </Text>
          </View>

          <Ionicons name="call-outline" size={22} />
        </View>

        {/* CHAT LIST */}
        <FlatList
          data={[...messages].reverse()}
          inverted
          keyboardShouldPersistTaps="handled"
          keyExtractor={(i) => i.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <Bubble
              item={item}
              isMine={item.senderId === userId}
            />
          )}
        />

        {/* ATTACHMENT PREVIEW */}
        {attachment && (
          <View style={styles.preview}>
            <Image source={{ uri: attachment }} style={styles.previewImg} />
            <Pressable onPress={() => setAttachment(null)} style={styles.close}>
              <Ionicons name="close" color="#fff" />
            </Pressable>
          </View>
        )}

        {/* INPUT BAR */}
        <View style={styles.inputBar}>
          <Pressable onPress={pickImage}>
            <Ionicons name="image-outline" size={22} />
          </Pressable>

          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Message..."
            style={styles.input}
            multiline
          />

          <Pressable onPress={send} style={styles.send}>
            <Ionicons name="send" color="#fff" size={16} />
          </Pressable>
        </View>

      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/* ----------------------------- STYLES ----------------------------- */
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ECE5DD', // WhatsApp background feel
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

  title: {
    fontSize: 16,
    fontFamily: Typography.display,
  },

  subtitle: {
    fontSize: 12,
    color: 'green',
  },

  list: {
    padding: 12,
  },

  row: {
    flexDirection: 'row',
    marginVertical: 4,
    alignItems: 'flex-end',
  },

  left: { justifyContent: 'flex-start' },
  right: { justifyContent: 'flex-end' },

  bubble: {
    maxWidth: '75%',
    padding: 10,
    borderRadius: 16,
  },

  mine: {
    backgroundColor: '#075E54',
    borderTopRightRadius: 4,
  },

  theirs: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 4,
  },

  text: {
    fontSize: 14,
    color: '#111',
  },

  time: {
    fontSize: 10,
    marginTop: 4,
    color: '#777',
    alignSelf: 'flex-end',
  },

  image: {
    width: 200,
    height: 180,
    borderRadius: 12,
    marginTop: 6,
  },

  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    backgroundColor: '#fff',
    gap: 10,
  },

  input: {
    flex: 1,
    backgroundColor: '#f3f3f3',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    maxHeight: 100,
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

  /* typing dots */
  typingRow: {
    flexDirection: 'row',
    gap: 4,
    marginTop: 2,
  },

  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#888',
  },
});
