import {
  collection,
  doc,
  getDoc,
  getDocFromCache,
  getDocs,
  getDocsFromCache,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
  type DocumentData,
  type QueryConstraint,
} from 'firebase/firestore';

import { getFirebaseFirestore, firebaseReady } from '@/src/lib/firebase';
import type { AppUserProfile, CommissionSettings, MeasurementProfile, VendorPortfolioItem } from '@/src/types/domain';

function requireDb() {
  const db = getFirebaseFirestore();
  if (!db || !firebaseReady) {
    throw new Error('Firestore is not configured.');
  }
  return db;
}

function stripUndefined<T extends object>(value: T): Partial<T> {
  return Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined)) as Partial<T>;
}

export async function upsertUserProfile(profile: AppUserProfile) {
  const db = requireDb();
  await setDoc(
    doc(db, 'users', profile.uid),
    {
      ...stripUndefined(profile),
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}

export async function updateUserPresence(
  uid: string,
  presence: {
    isOnline: boolean;
    lastSeenAt?: string | null;
  },
) {
  const db = requireDb();
  await setDoc(
    doc(db, 'users', uid),
    {
      isOnline: presence.isOnline,
      lastSeenAt: presence.lastSeenAt ?? new Date().toISOString(),
      chatPresence: {
        isOnline: presence.isOnline,
        lastSeenAt: presence.lastSeenAt ?? new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}

export async function fetchUserProfile(uid: string) {
  const db = requireDb();
  const ref = doc(db, 'users', uid);

  try {
    const snapshot = await getDoc(ref);
    return snapshot.exists() ? (snapshot.data() as AppUserProfile) : null;
  } catch {
    try {
      const snapshot = await getDocFromCache(ref);
      return snapshot.exists() ? (snapshot.data() as AppUserProfile) : null;
    } catch {
      return null;
    }
  }
}

export function listenToUserProfile(uid: string, callback: (profile: AppUserProfile | null) => void) {
  const db = requireDb();
  return onSnapshot(
    doc(db, 'users', uid),
    (snapshot) => {
      callback(snapshot.exists() ? (snapshot.data() as AppUserProfile) : null);
    },
    () => {
      callback(null);
    },
  );
}

export async function saveMeasurementProfile(userId: string, profile: MeasurementProfile) {
  const db = requireDb();
  await setDoc(doc(db, 'users', userId, 'measurements', profile.id), {
    ...stripUndefined(profile),
    updatedAt: serverTimestamp(),
  });
}

export async function saveVendorPortfolioItem(vendorId: string, item: VendorPortfolioItem) {
  const db = requireDb();
  await setDoc(doc(db, 'vendors', vendorId, 'portfolio', item.id), {
    ...stripUndefined(item),
    updatedAt: serverTimestamp(),
  });
}

export async function loadCommissionSettings(): Promise<CommissionSettings | null> {
  const db = requireDb();
  const ref = doc(db, 'settings', 'commission');

  try {
    const snapshot = await getDoc(ref);
    return snapshot.exists() ? (snapshot.data() as CommissionSettings) : null;
  } catch {
    try {
      const snapshot = await getDocFromCache(ref);
      return snapshot.exists() ? (snapshot.data() as CommissionSettings) : null;
    } catch {
      return null;
    }
  }
}

export async function setCommissionSettings(settings: CommissionSettings) {
  const db = requireDb();
  await setDoc(doc(db, 'settings', 'commission'), {
    ...stripUndefined(settings),
    updatedAt: serverTimestamp(),
  });
}

export async function listCollection<T = DocumentData>(
  path: string,
  constraints: QueryConstraint[] = [],
): Promise<T[]> {
  const db = requireDb();
  const ref = query(collection(db, path), ...constraints);

  try {
    const snap = await getDocs(ref);
    return snap.docs.map((item) => item.data() as T);
  } catch {
    try {
      const snap = await getDocsFromCache(ref);
      return snap.docs.map((item) => item.data() as T);
    } catch {
      return [];
    }
  }
}

export function collectionStream<T = DocumentData>(
  path: string,
  constraints: QueryConstraint[],
  callback: (items: T[]) => void,
) {
  const db = requireDb();
  return onSnapshot(
    query(collection(db, path), ...constraints),
    (snap) => {
      callback(snap.docs.map((item) => item.data() as T));
    },
    () => {
      callback([]);
    },
  );
}

export const firestoreQueries = {
  myOrders: (uid: string) => [where('customerId', '==', uid), orderBy('createdAt', 'desc')],
  myAppointments: (uid: string) => [where('customerId', '==', uid), orderBy('scheduledAt', 'asc')],
  vendorOrders: (uid: string) => [where('vendorId', '==', uid), orderBy('createdAt', 'desc')],
};
