import {
  addDoc,
  arrayUnion,
  collection,
  doc,
  increment,
  onSnapshot,
  orderBy,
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
  typingBy?: string | null;
  typingUpdatedAt?: unknown;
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

function stripUndefined<T extends Record<string, unknown>>(value: T) {
  return Object.fromEntries(
    Object.entries(value).filter(([, entry]) => entry !== undefined),
  ) as Partial<T>;
}

function sanitizeFirestoreValue(value: unknown): unknown {
  if (value === undefined) {
    return undefined;
  }

  if (Array.isArray(value)) {
    return value
      .map((item) => sanitizeFirestoreValue(item))
      .filter((item) => item !== undefined);
  }

  if (
    value !== null &&
    typeof value === 'object' &&
    Object.getPrototypeOf(value) === Object.prototype
  ) {
    return Object.fromEntries(
      Object.entries(value)
        .map(([key, entry]) => [key, sanitizeFirestoreValue(entry)])
        .filter(([, entry]) => entry !== undefined),
    );
  }

  return value;
}

function compactStrings(values: (string | undefined | null)[]) {
  return values.filter((value): value is string => typeof value === 'string' && value.length > 0);
}

function isTimestampFresh(value: unknown, maxAgeMs: number) {
  if (!value) {
    return false;
  }

  if (typeof value === 'object' && value !== null && typeof (value as { toDate?: () => Date }).toDate === 'function') {
    return Date.now() - (value as { toDate: () => Date }).toDate().getTime() <= maxAgeMs;
  }

  if (typeof value === 'object' && value !== null && 'seconds' in value) {
    return Date.now() - Number((value as { seconds: number }).seconds) * 1000 <= maxAgeMs;
  }

  const parsed = new Date(value as string | number | Date);
  if (Number.isNaN(parsed.getTime())) {
    return false;
  }

  return Date.now() - parsed.getTime() <= maxAgeMs;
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

export function listenToChatConversation(
  conversationId: string,
  callback: (item: ChatConversation | null) => void,
): Unsubscribe {
  const db = requireDb();
  return onSnapshot(
    doc(db, 'conversations', conversationId),
    (snapshot) => {
      callback(snapshot.exists() ? ({ id: snapshot.id, ...(snapshot.data() as ChatConversation) }) : null);
    },
    () => {
      callback(null);
    },
  );
}

export async function seedChatConversation(seed: ConversationSeed) {
  const conversationId = seed.conversationId ?? getChatConversationId(seed.orderId);
  const ref = getConversationRef(conversationId);

  await setDoc(
    ref,
    sanitizeFirestoreValue(
      stripUndefined({
      ...seed,
      threadType: seed.threadType ?? 'order',
      threadLabel: seed.threadLabel ?? '',
      participantIds: [seed.customerId, seed.vendorId],
      lastMessage: '',
      lastMessageAtLabel: '',
      unreadCountCustomer: 0,
      unreadCountVendor: 0,
      typingBy: null,
      typingUpdatedAt: null,
      updatedAt: serverTimestamp(),
      updatedAtLabel: '',
      }),
    ),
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
  senderRole?: ChatRole;
  text: string;
  imageUri?: string | null;
}) {
  const conversationRef = getConversationRef(conversationId);
  const messagesRef = getMessagesRef(conversationId);
  const resolvedSenderRole: ChatRole =
    senderRole ?? (senderId === vendorId ? 'vendor' : 'customer');
  const recipientRole = oppositeRole(resolvedSenderRole);

  await setDoc(
    conversationRef,
    sanitizeFirestoreValue(
      stripUndefined({
      orderId,
      orderNumber,
      tailorName,
      dressTitle,
      customerId,
      vendorId,
      participantIds: [customerId, vendorId],
      updatedAt: serverTimestamp(),
      }),
    ),
    { merge: true },
  );

  await addDoc(messagesRef, {
    text,
    imageUri,
    senderId,
    senderRole: resolvedSenderRole,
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
    ...(compactStrings([customerId, vendorId]).length > 0
      ? { participantIds: arrayUnion(...compactStrings([customerId, vendorId])) }
      : {}),
  });
}

export async function markConversationRead(conversationId: string, role: ChatRole) {
  const ref = getConversationRef(conversationId);
  await updateDoc(ref, {
    [roleUnreadKey(role)]: 0,
    updatedAt: serverTimestamp(),
  });
}

export async function setConversationTyping(conversationId: string, userId: string, isTyping: boolean) {
  const ref = getConversationRef(conversationId);
  await setDoc(
    ref,
    {
      typingBy: isTyping ? userId : null,
      typingUpdatedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}

export async function markMessageRead(conversationId: string, messageId: string, userId: string) {
  const db = requireDb();
  const readBy = compactStrings([userId]);
  if (readBy.length === 0) {
    return;
  }
  await updateDoc(doc(db, 'conversations', conversationId, 'messages', messageId), {
    readBy: arrayUnion(...readBy),
  });
}

export function isTypingFresh(conversation: ChatConversation | null, userId: string | null, maxAgeMs = 5000) {
  if (!conversation?.typingBy || !userId || conversation.typingBy === userId) {
    return false;
  }

  return isTimestampFresh(conversation.typingUpdatedAt, maxAgeMs);
}
