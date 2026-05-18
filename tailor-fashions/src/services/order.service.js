import { addDoc, collection, doc, getDoc, increment, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';

import { getFirebaseFirestore, firebaseReady } from '@/src/lib/firebase';
import { calculateCommission } from '@/src/services/tailor.service';
import { seedChatConversation } from '@/src/services/chat.service';

function requireDb() {
  const db = getFirebaseFirestore();
  if (!db || !firebaseReady) {
    throw new Error('Firestore is not configured.');
  }
  return db;
}

function toNumber(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : 0;
}

function stripUndefined(value) {
  return Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined));
}

function normalizeTextList(values) {
  return Array.isArray(values) ? values.filter((item) => typeof item === 'string' && item.length > 0) : [];
}

async function reserveVendorPayout({
  orderId,
  vendorId,
  vendorShare,
  commission,
  amount,
  currency,
  orderNumber,
  dressTitle,
}) {
  const db = requireDb();
  const timestamp = serverTimestamp();

  await Promise.all([
    setDoc(
      doc(db, 'wallets', vendorId),
      {
        pendingBalance: increment(vendorShare),
        currency,
        updatedAt: timestamp,
      },
      { merge: true },
    ),
    setDoc(
      doc(db, 'commissions', orderId),
      {
        orderId,
        vendorId,
        amount,
        commission: commission.platformFee,
        vendorShare,
        currency,
        status: 'pending',
        orderNumber,
        dressTitle,
        createdAt: timestamp,
        updatedAt: timestamp,
      },
      { merge: true },
    ),
    setDoc(
      doc(db, 'transactions', orderId),
      {
        id: orderId,
        orderId,
        tailorId: vendorId,
        title: `Order #${orderNumber}`,
        amount: vendorShare,
        currency,
        type: 'credit',
        status: 'pending',
        createdAt: timestamp,
        updatedAt: timestamp,
      },
      { merge: true },
    ),
  ]);
}

export async function createCustomerOrder({
  customerId,
  customerName,
  customerPhotoURL,
  dress,
  tailor,
  size,
  measurementProfile,
  customDescription,
  referenceImages,
  paymentMethod,
  isCustomOrder = false,
}) {
  const db = requireDb();
  const amount = toNumber(dress?.price ?? 0);
  const commission = calculateCommission(amount);
  const orderNumber = `${Date.now()}`.slice(-6);
  const photos = normalizeTextList(dress?.photos);
  const customImages = normalizeTextList(referenceImages);
  const selectedMeasurementProfile = measurementProfile
    ? stripUndefined({
        id: measurementProfile.id,
        label: measurementProfile.label,
        bust: measurementProfile.bust,
        waist: measurementProfile.waist,
        hips: measurementProfile.hips,
        inseam: measurementProfile.inseam,
        shoulder: measurementProfile.shoulder,
        height: measurementProfile.height,
        notes: measurementProfile.notes,
      })
    : null;

  const orderPayload = stripUndefined({
    orderNumber,
    customerId,
    customerName,
    customerPhotoURL: customerPhotoURL ?? null,
    tailorId: tailor?.id,
    vendorId: tailor?.id,
    tailorName: tailor?.shopName,
    dressId: dress?.id,
    dressTitle: dress?.title,
    title: dress?.title,
    thumbnail: photos[0] ?? null,
    photos,
    totalAmount: amount,
    price: amount,
    currency: dress?.currency ?? 'GHS',
    status: 'pending',
    progress: 10,
    step: 1,
    statusMessage: 'Order received',
    type: isCustomOrder ? 'custom' : 'standard',
    size: size || null,
    sizeLabel: size === 'My measurements' ? selectedMeasurementProfile?.label || 'My measurements' : size || null,
    measurementProfileId: selectedMeasurementProfile?.id ?? null,
    measurementProfile: selectedMeasurementProfile,
    customDescription: customDescription || null,
    referenceImages: customImages,
    customImages,
    paymentMethod,
    paymentStatus: 'pending',
    platformFee: commission.platformFee,
    tailorEarns: commission.tailorEarns,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    orderDate: new Date().toISOString(),
  });

  const refDoc = await addDoc(collection(db, 'orders'), orderPayload);

  if (tailor?.id) {
    await reserveVendorPayout({
      orderId: refDoc.id,
      vendorId: tailor.id,
      vendorShare: commission.tailorEarns,
      commission,
      amount,
      currency: dress?.currency ?? 'GHS',
      orderNumber,
      dressTitle: dress?.title || 'Custom order',
    });
  }

  await seedChatConversation({
    conversationId: refDoc.id,
    orderId: refDoc.id,
    orderNumber,
    tailorName: tailor?.shopName || 'Tailor shop',
    dressTitle: dress?.title || 'Custom order',
    customerId,
    vendorId: tailor?.id || '',
  });

  return {
    id: refDoc.id,
    orderNumber,
  };
}

export async function confirmCustomerOrderReceived(orderId) {
  const db = requireDb();
  const orderRef = doc(db, 'orders', orderId);
  const orderSnap = await getDoc(orderRef);
  if (!orderSnap.exists()) {
    throw new Error('Order not found.');
  }

  const order = orderSnap.data() || {};
  const vendorId = String(order.vendorId ?? order.tailorId ?? '');
  const vendorShare = toNumber(order.tailorEarns ?? order.vendorShare ?? Number(order.totalAmount ?? order.price ?? 0));
  const currency = String(order.currency ?? 'GHS');

  await updateDoc(doc(db, 'orders', orderId), {
    status: 'completed',
    progress: 100,
    step: 5,
    statusMessage: 'Order received and confirmed by customer',
    customerConfirmedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  if (vendorId) {
    await Promise.all([
      setDoc(
        doc(db, 'wallets', vendorId),
        {
          pendingBalance: increment(-vendorShare),
          balance: increment(vendorShare),
          currency,
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      ),
      setDoc(
        doc(db, 'commissions', orderId),
        {
          status: 'settled',
          settledAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      ),
      setDoc(
        doc(db, 'transactions', orderId),
        {
          status: 'available',
          settledAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      ),
    ]);
  }
}
