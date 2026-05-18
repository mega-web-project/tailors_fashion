import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import * as FileSystem from 'expo-file-system/legacy';

import { getFirebaseFirestore, firebaseReady } from '@/src/lib/firebase';
import { toDataUrl, uploadBase64File, uploadFile } from '@/src/services/storage.service';

function requireDb() {
  const db = getFirebaseFirestore();
  if (!db || !firebaseReady) {
    throw new Error('Firestore is not configured.');
  }
  return db;
}

function cleanUndefined(value) {
  return Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined));
}

function toNumber(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : 0;
}

function toMillis(value) {
  if (!value) {
    return 0;
  }

  if (typeof value?.toDate === 'function') {
    return value.toDate().getTime();
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? 0 : parsed.getTime();
}

export async function getVendorProfile(uid) {
  const db = requireDb();
  const snapshot = await getDoc(doc(db, 'tailorProfiles', uid));
  return snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null;
}

export const getTailorProfile = getVendorProfile;

export async function updateVendorProfile(uid, data) {
  const db = requireDb();
  await setDoc(doc(db, 'tailorProfiles', uid), {
    ...cleanUndefined(data),
    updatedAt: serverTimestamp(),
  }, { merge: true });
}

export const updateTailorProfile = updateVendorProfile;

export function subscribeVendorOrders(tailorId, callback) {
  const db = requireDb();
  const q = query(collection(db, 'orders'), where('tailorId', '==', tailorId));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((item) => ({ id: item.id, ...item.data() }))
        .sort((left, right) => toMillis(right.createdAt) - toMillis(left.createdAt));

      callback(items);
    },
    (error) => {
      console.error('[vendor.service] subscribeVendorOrders failed', { tailorId, error });
      callback([]);
    },
  );
}

export const subscribeTailorOrders = subscribeVendorOrders;

export async function updateOrderStatus(orderId, status, extra = {}) {
  const db = requireDb();
  await updateDoc(doc(db, 'orders', orderId), {
    status,
    updatedAt: serverTimestamp(),
    ...cleanUndefined(extra),
  });
  // TODO: trigger Cloud Function or FCM notification to the customer.
}

export async function uploadVendorImage(uri, path) {
  try {
    return await uploadFile(path, uri);
  } catch (error) {
    console.warn('[vendor.service] Falling back to inline image data after storage upload failure', {
      path,
      error,
    });

    const base64 = await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    return toDataUrl(base64, path.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg');
  }
}

export const uploadImage = uploadVendorImage;

export async function createVendorListing(tailorId, listingData, imageFiles) {
  const db = requireDb();
  const timestamp = Date.now();
  const photos = [];

  for (let index = 0; index < imageFiles.length; index += 1) {
    const image = imageFiles[index];
    const path = `dresses/${tailorId}/${timestamp}_${index}.jpg`;
    const base64 = typeof image === 'string' ? image : image?.base64;
    if (!base64) {
      continue;
    }

    let downloadUrl;
    try {
      downloadUrl = await uploadBase64File(path, base64);
    } catch (error) {
      console.warn('[vendor.service] Falling back to inline image data for listing photo', {
        tailorId,
        path,
        error,
      });
      downloadUrl = toDataUrl(base64);
    }
    photos.push(downloadUrl);
  }

  const refDoc = await addDoc(collection(db, 'dresses'), {
    tailorId,
    title: listingData.title,
    description: listingData.description,
    category: listingData.category,
    price: toNumber(listingData.price),
    fabricType: listingData.fabricType,
    sizes: listingData.sizes ?? [],
    photos,
    allowCustomSizing: Boolean(listingData.allowCustomSizing),
    isAvailable: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return { id: refDoc.id, photos };
}

export const createListing = createVendorListing;

export async function updateListing(dressId, data) {
  const db = requireDb();
  await updateDoc(doc(db, 'dresses', dressId), {
    ...cleanUndefined(data),
    updatedAt: serverTimestamp(),
  });
}

export async function deleteListing(dressId, photoUrls = []) {
  const db = requireDb();
  await deleteDoc(doc(db, 'dresses', dressId));
  // TODO: delete each storage object associated with photoUrls.
}

export async function toggleVendorListingAvailability(dressId, isAvailable) {
  const db = requireDb();
  await updateDoc(doc(db, 'dresses', dressId), {
    isAvailable,
    updatedAt: serverTimestamp(),
  });
}

export const toggleListingAvailability = toggleVendorListingAvailability;

export function subscribeVendorWallet(tailorId, callback) {
  const db = requireDb();
  return onSnapshot(
    doc(db, 'wallets', tailorId),
    (snapshot) => {
      callback(snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null);
    },
    (error) => {
      console.error('[vendor.service] subscribeVendorWallet failed', { tailorId, error });
      callback(null);
    },
  );
}

export const subscribeWallet = subscribeVendorWallet;

export async function fetchVendorTransactions(tailorId, filter = 'all', lastDoc = null) {
  const db = requireDb();
  const constraints = [where('tailorId', '==', tailorId)];
  if (filter !== 'all') {
    constraints.push(where('type', '==', filter === 'Credits' ? 'credit' : 'payout'));
  }
  constraints.push(limit(50));

  const snapshot = await getDocs(query(collection(db, 'transactions'), ...constraints));
  const items = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
  items.sort((left, right) => {
    const leftTime = left.createdAt?.toDate?.() ? left.createdAt.toDate().getTime() : new Date(left.createdAt || 0).getTime();
    const rightTime = right.createdAt?.toDate?.() ? right.createdAt.toDate().getTime() : new Date(right.createdAt || 0).getTime();
    return rightTime - leftTime;
  });

  return {
    items,
    lastDoc: lastDoc ?? snapshot.docs.at(-1) ?? null,
  };
}

export const fetchTransactions = fetchVendorTransactions;

export async function submitVendorPayoutRequest(tailorId, amount, method, accountName) {
  const db = requireDb();
  await addDoc(collection(db, 'payoutRequests'), {
    tailorId,
    amount: toNumber(amount),
    method,
    accountName,
    status: 'pending',
    requestedAt: serverTimestamp(),
  });
}

export const submitPayoutRequest = submitVendorPayoutRequest;

export async function sendMessage(orderId, senderId, text, imageUrl = null) {
  const db = requireDb();
  await addDoc(collection(db, 'messages'), {
    orderId,
    senderId,
    text: text || null,
    imageUrl: imageUrl || null,
    timestamp: serverTimestamp(),
  });
  // TODO: trigger FCM notification to the other party.
}

export function subscribeMessages(orderId, callback) {
  const db = requireDb();
  const q = query(collection(db, 'messages'), where('orderId', '==', orderId), orderBy('timestamp', 'asc'));
  return onSnapshot(
    q,
    (snapshot) => {
      callback(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })));
    },
    (error) => {
      console.error('[tailor.service] subscribeMessages failed', { orderId, error });
      callback([]);
    },
  );
}

export function calculateCommission(price, rate = 10) {
  const numericPrice = toNumber(price);
  const platformFee = Math.round((numericPrice * rate) / 100 * 100) / 100;
  const tailorEarns = Math.round((numericPrice - platformFee) * 100) / 100;
  return { platformFee, tailorEarns };
}

export function formatGHS(amount) {
  return `GHS ${toNumber(amount).toLocaleString('en-GH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
