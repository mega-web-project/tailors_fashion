import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';

initializeApp();

const db = getFirestore();
const messaging = getMessaging();

type NotificationPayload = {
  customerId: string;
  title: string;
  body: string;
  type: 'message' | 'order_created';
  data?: Record<string, string>;
};

async function getUserPushTokens(userId: string): Promise<string[]> {
  const snapshot = await db.collection('users').doc(userId).get();
  if (!snapshot.exists) {
    return [];
  }

  const data = snapshot.data() as {
    pushTokens?: unknown;
    deviceTokens?: unknown;
    fcmTokens?: unknown;
    expoPushTokens?: unknown;
    pushToken?: unknown;
    deviceToken?: unknown;
  };

  const tokens: string[] = [];
  for (const value of [data.pushTokens, data.deviceTokens, data.fcmTokens, data.expoPushTokens]) {
    if (Array.isArray(value)) {
      for (const token of value) {
        if (typeof token === 'string' && token.length > 0) {
          tokens.push(token);
        }
      }
    }
  }

  if (typeof data.pushToken === 'string' && data.pushToken.length > 0) {
    tokens.push(data.pushToken);
  }

  if (typeof data.deviceToken === 'string' && data.deviceToken.length > 0) {
    tokens.push(data.deviceToken);
  }

  return [...new Set(tokens)];
}

async function writeNotification(payload: NotificationPayload) {
  await db.collection('notifications').add({
    customerId: payload.customerId,
    userId: payload.customerId,
    recipientId: payload.customerId,
    type: payload.type,
    title: payload.title,
    body: payload.body,
    data: payload.data ?? {},
    createdAt: FieldValue.serverTimestamp(),
    read: false,
    isRead: false,
  });
}

async function sendPushNotification(payload: NotificationPayload) {
  const tokens = await getUserPushTokens(payload.customerId);
  if (tokens.length === 0) {
    return;
  }

  await messaging.sendEachForMulticast({
    tokens,
    notification: {
      title: payload.title,
      body: payload.body,
    },
    data: payload.data ?? {},
  });
}

async function fanOutNotification(payload: NotificationPayload) {
  await writeNotification(payload);
  try {
    await sendPushNotification(payload);
  } catch (error) {
    console.error('[notifications] push fan-out failed', {
      customerId: payload.customerId,
      type: payload.type,
      error,
    });
  }
}

export const authSendPhoneOtp = onCall(async (request) => {
  const phoneNumber = String(request.data.phoneNumber ?? '').trim();
  if (!phoneNumber) {
    throw new HttpsError('invalid-argument', 'Phone number is required.');
  }

  // Production note:
  // Send the SMS through your preferred provider here (Twilio, MessageBird, etc).
  // Store a hashed verification code with an expiry timestamp in Firestore.
  const verificationId = `${phoneNumber}_${Date.now()}`;

  await db.collection('otp_sessions').doc(verificationId).set({
    phoneNumber,
    createdAt: FieldValue.serverTimestamp(),
    expiresAt: Date.now() + 1000 * 60 * 10,
  });

  return { verificationId, expiresAt: new Date(Date.now() + 1000 * 60 * 10).toISOString() };
});

export const authConfirmPhoneOtp = onCall(async (request) => {
  const verificationId = String(request.data.verificationId ?? '').trim();
  const code = String(request.data.code ?? '').trim();
  if (!verificationId || !code) {
    throw new HttpsError('invalid-argument', 'Verification ID and code are required.');
  }

  const sessionRef = db.collection('otp_sessions').doc(verificationId);
  const sessionSnap = await sessionRef.get();
  if (!sessionSnap.exists) {
    throw new HttpsError('not-found', 'OTP session not found.');
  }

  const session = sessionSnap.data() as { phoneNumber: string; codeHash?: string; expiresAt: number };
  if (Date.now() > session.expiresAt) {
    throw new HttpsError('deadline-exceeded', 'OTP session expired.');
  }

  // Production note:
  // Compare the provided code with a securely hashed value.
  // This scaffold accepts the flow shape only.
  const uid = session.phoneNumber.replace(/[^a-zA-Z0-9]/g, '');
  const customToken = await getAuth().createCustomToken(`phone_${uid}`);

  return { customToken };
});

export const onOrderCreated = onDocumentCreated('orders/{orderId}', async (event) => {
  const order = event.data?.data() as { vendorId?: string; customerId?: string; orderId?: string } | undefined;
  if (!order?.vendorId) {
    return;
  }

  await fanOutNotification({
    customerId: order.vendorId,
    type: 'order_created',
    title: 'New order received',
    body: 'A customer has placed a new order in your shop.',
    data: {
      orderId: String(order.orderId ?? event.params.orderId),
      tailorId: String(order.vendorId),
      customerId: String(order.customerId ?? ''),
    },
  });
});

export const onChatMessageCreated = onDocumentCreated(
  'conversations/{conversationId}/messages/{messageId}',
  async (event) => {
    const message = event.data?.data() as
      | {
          text?: string;
          imageUri?: string | null;
          senderId?: string;
          senderRole?: 'customer' | 'vendor';
        }
      | undefined;

    if (!message?.senderId) {
      return;
    }

    const conversationId = String(event.params.conversationId);
    const conversationSnap = await db.collection('conversations').doc(conversationId).get();
    if (!conversationSnap.exists) {
      return;
    }

    const conversation = conversationSnap.data() as {
      customerId?: string;
      vendorId?: string;
      tailorName?: string;
      orderNumber?: string;
      threadType?: 'order' | 'tailor';
    };

    const recipientId = message.senderRole === 'customer' ? String(conversation.vendorId ?? '') : String(conversation.customerId ?? '');
    if (!recipientId) {
      return;
    }

    const title =
      conversation.threadType === 'tailor'
        ? `New message from ${conversation.tailorName || 'your tailor'}`
        : `Order #${conversation.orderNumber || conversationId}`;
    const body = message.text?.trim() || (message.imageUri ? 'Sent an image' : 'You have a new message');

    await fanOutNotification({
      customerId: recipientId,
      type: 'message',
      title,
      body,
      data: {
        conversationId,
        orderId: conversationId,
        senderId: String(message.senderId),
        recipientId,
      },
    });
  },
);

export const settleCommission = onCall(async (request) => {
  const { orderId } = request.data ?? {};
  if (!orderId) {
    throw new HttpsError('invalid-argument', 'orderId is required.');
  }

  const orderRef = db.collection('orders').doc(orderId);
  const commissionRef = db.collection('commissions').doc(orderId);
  const orderSnap = await orderRef.get();
  if (!orderSnap.exists) {
    throw new HttpsError('not-found', 'Order not found.');
  }

  const order = orderSnap.data() as {
    vendorId: string;
    amount: number;
    currency: string;
    commissionRate: number;
  };

  const commission = Math.round(order.amount * order.commissionRate * 100) / 100;
  const vendorShare = Math.round((order.amount - commission) * 100) / 100;

  await commissionRef.set({
    orderId,
    vendorId: order.vendorId,
    amount: order.amount,
    commission,
    vendorShare,
    currency: order.currency,
    status: 'settled',
    createdAt: FieldValue.serverTimestamp(),
    settledAt: FieldValue.serverTimestamp(),
  });
});
