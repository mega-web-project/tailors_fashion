import { collection, doc, onSnapshot, orderBy, query, setDoc, type Unsubscribe, where } from 'firebase/firestore';

import { getFirebaseFirestore, firebaseReady } from '@/src/lib/firebase';
import { listenToUserProfile } from '@/src/services/firestore.service';
import { subscribeCustomerHomeFeed } from '@/src/services/customerFeed.service';

type CustomerOrder = {
  id: string;
  dressId: string;
  tailorId: string;
  dressTitle: string;
  tailorName: string;
  status: string;
  totalAmount: number;
  createdAt: string;
  updatedAt?: string;
  progress?: number;
  step?: number;
  statusMessage?: string;
  thumbnail?: string | null;
  customerId?: string;
};

type CustomerReview = {
  reviewerName: string;
  rating: number;
  comment: string;
  createdAt: string;
};

type CustomerNotification = {
  id: string;
  title: string;
  body: string;
  time: string;
  createdAt?: string;
  isRead?: boolean;
};

type CustomerMeasurement = {
  id: string;
  label: string;
  bust?: number;
  waist?: number;
  hips?: number;
  inseam?: number;
  shoulder?: number;
  height?: number;
  notes?: string;
};

function requireDb() {
  const db = getFirebaseFirestore();
  if (!db || !firebaseReady) {
    throw new Error('Firestore is not configured.');
  }
  return db;
}

function toMillis(value: unknown) {
  if (!value) {
    return 0;
  }

  if (typeof value === 'object' && value !== null && typeof (value as { toDate?: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().getTime();
  }

  const parsed = new Date(value as string | number | Date);
  return Number.isNaN(parsed.getTime()) ? 0 : parsed.getTime();
}

function toLabel(value: unknown) {
  if (!value) {
    return new Date(0).toLocaleDateString();
  }

  if (typeof value === 'object' && value !== null && typeof (value as { toDate?: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  const parsed = new Date(value as string | number | Date);
  if (Number.isNaN(parsed.getTime())) {
    return String(value);
  }

  return parsed.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function mapOrderDoc(snapshot: { id: string; data: () => Record<string, unknown> }): CustomerOrder {
  const data = snapshot.data() || {};
  const createdAt = data.createdAt ?? data.updatedAt ?? data.orderDate ?? '';
  return {
    id: snapshot.id,
    dressId: String(data.dressId ?? ''),
    tailorId: String(data.tailorId ?? ''),
    dressTitle: String(data.dressTitle ?? data.title ?? 'Custom order'),
    tailorName: String(data.tailorName ?? data.vendorName ?? 'Tailor shop'),
    status: String(data.status ?? 'pending'),
    totalAmount: Number(data.totalAmount ?? data.amount ?? 0),
    createdAt: toLabel(createdAt),
    updatedAt: toLabel(data.updatedAt ?? createdAt),
    progress: data.progress == null ? undefined : Number(data.progress),
    step: data.step == null ? undefined : Number(data.step),
    statusMessage: data.statusMessage ? String(data.statusMessage) : undefined,
    thumbnail:
      typeof data.thumbnail === 'string'
        ? data.thumbnail
        : typeof data.image === 'string'
          ? data.image
          : typeof data.coverImage === 'string'
            ? data.coverImage
            : null,
    customerId: data.customerId ? String(data.customerId) : undefined,
  };
}

function mapReviewDoc(snapshot: { data: () => Record<string, unknown> }): CustomerReview {
  const data = snapshot.data() || {};
  return {
    reviewerName: String(data.reviewerName ?? data.customerName ?? 'Customer'),
    rating: Number(data.rating ?? 0),
    comment: String(data.comment ?? ''),
    createdAt: toLabel(data.createdAt ?? data.updatedAt ?? ''),
  };
}

function mapNotificationDoc(snapshot: { id: string; data: () => Record<string, unknown> }): CustomerNotification {
  const data = snapshot.data() || {};
  return {
    id: snapshot.id,
    title: String(data.title ?? data.type ?? 'Notification'),
    body: String(data.body ?? data.message ?? ''),
    time: toLabel(data.createdAt ?? data.updatedAt ?? data.sentAt ?? ''),
    createdAt: toLabel(data.createdAt ?? data.updatedAt ?? data.sentAt ?? ''),
    isRead: Boolean(data.isRead ?? data.read ?? false),
  };
}

function mapMeasurementDoc(snapshot: { id: string; data: () => Record<string, unknown> }): CustomerMeasurement {
  const data = snapshot.data() || {};
  return {
    id: snapshot.id,
    label: String(data.label ?? 'Measurement profile'),
    bust: data.bust == null ? undefined : Number(data.bust),
    waist: data.waist == null ? undefined : Number(data.waist),
    hips: data.hips == null ? undefined : Number(data.hips),
    inseam: data.inseam == null ? undefined : Number(data.inseam),
    shoulder: data.shoulder == null ? undefined : Number(data.shoulder),
    height: data.height == null ? undefined : Number(data.height),
    notes: data.notes ? String(data.notes) : undefined,
  };
}

export function subscribeCustomerMarketplace(callback: (feed: { dresses: unknown[]; tailors: unknown[] }) => void) {
  return subscribeCustomerHomeFeed(callback);
}

export function subscribeCustomerOrders(userId: string, callback: (items: CustomerOrder[]) => void): Unsubscribe {
  const db = requireDb();
  return onSnapshot(
    query(collection(db, 'orders'), where('customerId', '==', userId)),
    (snapshot) => {
      const items = snapshot.docs.map((item) => mapOrderDoc(item)).sort((left, right) => toMillis(right.updatedAt ?? right.createdAt) - toMillis(left.updatedAt ?? left.createdAt));
      callback(items);
    },
    () => {
      callback([]);
    },
  );
}

export function subscribeCustomerMeasurements(
  userId: string,
  callback: (items: CustomerMeasurement[]) => void,
): Unsubscribe {
  const db = requireDb();
  return onSnapshot(
    collection(db, 'users', userId, 'measurements'),
    (snapshot) => {
      const items = snapshot.docs
        .map((item) => mapMeasurementDoc(item))
        .sort((left, right) => left.label.localeCompare(right.label));
      callback(items);
    },
    () => {
      callback([]);
    },
  );
}

export function subscribeCustomerReviews(userId: string, callback: (items: CustomerReview[]) => void): Unsubscribe {
  const db = requireDb();
  return onSnapshot(
    query(collection(db, 'reviews'), where('customerId', '==', userId), orderBy('createdAt', 'desc')),
    (snapshot) => {
      const items = snapshot.docs.map((item) => mapReviewDoc(item));
      callback(items);
    },
    () => {
      callback([]);
    },
  );
}

export function subscribeCustomerNotifications(
  userId: string,
  callback: (items: CustomerNotification[]) => void,
): Unsubscribe {
  const db = requireDb();
  return onSnapshot(
    query(collection(db, 'notifications'), where('customerId', '==', userId), orderBy('createdAt', 'desc')),
    (snapshot) => {
      callback(snapshot.docs.map((item) => mapNotificationDoc(item)));
    },
    () => {
      callback([]);
    },
  );
}

export function subscribeCustomerIdentity(
  userId: string,
  callback: (payload: { customerId?: string; customerName?: string; customerPhotoURL?: string | null; wishlist?: string[] }) => void,
): Unsubscribe {
  return listenToUserProfile(userId, (profile) => {
    const wishlistField = profile ? ((profile as { wishlistDressIds?: unknown }).wishlistDressIds ?? (profile as { wishlist?: unknown }).wishlist) : undefined;
    callback({
      customerId: profile?.uid,
      customerName: profile?.fullName,
      customerPhotoURL: profile?.photoURL ?? null,
      wishlist: Array.isArray(wishlistField)
        ? wishlistField.filter((item): item is string => typeof item === 'string')
        : profile
          ? []
          : undefined,
    });
  });
}

export async function updateCustomerWishlist(userId: string | null, wishlist: string[]) {
  if (!userId) {
    return;
  }

  const db = requireDb();
  await setDoc(
    doc(db, 'users', userId),
    {
      wishlistDressIds: wishlist,
      updatedAt: new Date().toISOString(),
    },
    { merge: true },
  );
}
