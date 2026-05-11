import {
  addDoc,
  arrayUnion,
  collection,
  doc,
  increment,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';

import { getFirebaseFirestore, firebaseReady } from '@/src/lib/firebase';

export type ChatRole = 'customer' | 'vendor';

export type ChatConversation = {
  id: string;
  orderId: string;
  orderNumber: string;
  tailorName: string;
  dressTitle: string;
  customerId: string;
  vendorId: string;
  threadType?: 'order' | 'tailor';
  threadLabel?: string;
  lastMessage: string;
  lastMessageAt?: unknown;
  unreadCountCustomer?: number;
  unreadCountVendor?: number;
  participantIds?: string[];
  updatedAt?: unknown;
};

export type ChatMessage = {
  id: string;
  text: string;
  imageUri?: string | null;
  senderId: string;
  senderRole: ChatRole;
  createdAt?: unknown;
  createdAtLabel?: string;
  readBy?: string[];
};

type ConversationSeed = Pick<
  ChatConversation,
  'orderId' | 'orderNumber' | 'tailorName' | 'dressTitle' | 'customerId' | 'vendorId'
> & {
  conversationId?: string;
  threadType?: ChatConversation['threadType'];
  threadLabel?: string;
};

function requireDb() {
  const db = getFirebaseFirestore();
  if (!db || !firebaseReady) {
    throw new Error('Firestore is not configured.');
  }
  return db;
}

export function getChatConversationId(orderId: string) {
  return orderId.startsWith('order_') ? orderId : `order_${orderId}`;
}

export function getTailorChatConversationId(tailorId: string) {
  return `order_tailor_${tailorId}`;
}

function getConversationRef(conversationId: string) {
  const db = requireDb();
  return doc(db, 'conversations', conversationId);
}

function getMessagesRef(conversationId: string) {
  const db = requireDb();
  return collection(db, 'conversations', conversationId, 'messages');
}

function roleUnreadKey(role: ChatRole) {
  return role === 'customer' ? 'unreadCountCustomer' : 'unreadCountVendor';
}

function oppositeRole(role: ChatRole): ChatRole {
  return role === 'customer' ? 'vendor' : 'customer';
}

export function listenToChatConversations(
  userId: string,
  callback: (items: ChatConversation[]) => void,
): Unsubscribe {
  const db = requireDb();
  return onSnapshot(
    query(
      collection(db, 'conversations'),
      where('participantIds', 'array-contains', userId),
    ),
    (snapshot) => {
      callback(snapshot.docs.map((item) => ({ id: item.id, ...(item.data() as ChatConversation) })));
    },
    () => {
      callback([]);
    },
  );
}

export function listenToChatMessages(
  conversationId: string,
  callback: (items: ChatMessage[]) => void,
): Unsubscribe {
  const db = requireDb();
  return onSnapshot(
    query(collection(db, 'conversations', conversationId, 'messages'), orderBy('createdAt', 'asc')),
    (snapshot) => {
      callback(snapshot.docs.map((item) => ({ id: item.id, ...(item.data() as ChatMessage) })));
    },
    () => {
      callback([]);
    },
  );
}

export async function seedChatConversation(seed: ConversationSeed) {
  const conversationId = seed.conversationId ?? getChatConversationId(seed.orderId);
  const ref = getConversationRef(conversationId);

  await setDoc(
    ref,
    {
      ...seed,
      threadType: seed.threadType ?? 'order',
      threadLabel: seed.threadLabel ?? '',
      participantIds: [seed.customerId, seed.vendorId],
      lastMessage: '',
      lastMessageAtLabel: '',
      unreadCountCustomer: 0,
      unreadCountVendor: 0,
      updatedAt: serverTimestamp(),
      updatedAtLabel: '',
    },
    { merge: true },
  );

  return conversationId;
}

export async function sendChatMessage({
  conversationId,
  orderId,
  orderNumber,
  tailorName,
  dressTitle,
  customerId,
  vendorId,
  senderId,
  senderRole,
  text,
  imageUri = null,
}: {
  conversationId: string;
  orderId: string;
  orderNumber: string;
  tailorName: string;
  dressTitle: string;
  customerId: string;
  vendorId: string;
  senderId: string;
  senderRole: ChatRole;
  text: string;
  imageUri?: string | null;
}) {
  const conversationRef = getConversationRef(conversationId);
  const messagesRef = getMessagesRef(conversationId);
  const recipientRole = oppositeRole(senderRole);

  await setDoc(
    conversationRef,
    {
      orderId,
      orderNumber,
      tailorName,
      dressTitle,
      customerId,
      vendorId,
      participantIds: [customerId, vendorId],
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );

  await addDoc(messagesRef, {
    text,
    imageUri,
    senderId,
    senderRole,
    createdAt: serverTimestamp(),
    createdAtLabel: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    readBy: [senderId],
  });

  await updateDoc(conversationRef, {
    lastMessage: text || (imageUri ? 'Shared an image' : ''),
    lastMessageAt: serverTimestamp(),
    lastMessageAtLabel: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    updatedAt: serverTimestamp(),
    updatedAtLabel: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    [roleUnreadKey(recipientRole)]: increment(1),
    [roleUnreadKey(senderRole)]: 0,
    participantIds: arrayUnion(customerId, vendorId),
  });
}

export async function markConversationRead(conversationId: string, role: ChatRole) {
  const ref = getConversationRef(conversationId);
  await updateDoc(ref, {
    [roleUnreadKey(role)]: 0,
    updatedAt: serverTimestamp(),
  });
}
