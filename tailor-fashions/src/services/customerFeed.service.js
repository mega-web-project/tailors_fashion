import { collection, onSnapshot } from 'firebase/firestore';

import { getFirebaseFirestore, firebaseReady } from '@/src/lib/firebase';

function requireDb() {
  const db = getFirebaseFirestore();
  if (!db || !firebaseReady) {
    throw new Error('Firestore is not configured.');
  }
  return db;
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

function toIso(value) {
  if (!value) {
    return new Date(0).toISOString();
  }

  if (typeof value?.toDate === 'function') {
    return value.toDate().toISOString();
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date(0).toISOString() : parsed.toISOString();
}

function mapTailorProfile(snapshot) {
  const data = snapshot.data() || {};
  return {
    id: snapshot.id,
    shopName: data.shopName || data.fullName || 'Tailor shop',
    specialties: Array.isArray(data.specialties) ? data.specialties : [],
    rating: Number(data.rating ?? 0),
    reviewCount: Number(data.reviewCount ?? 0),
    isVerified: data.isVerified !== false,
    avatarImage: data.profilePhoto || data.photoURL || data.avatarImage || null,
    coverImage: data.coverImage || data.heroImage || data.profilePhoto || data.photoURL || null,
    portfolioImages: Array.isArray(data.portfolioImages) ? data.portfolioImages.filter(Boolean) : [],
    location: data.location || '',
    experienceYears: Number.parseInt(String(data.experienceYears ?? 0), 10) || 0,
  };
}

function mapDressDoc(snapshot, tailorProfiles) {
  const data = snapshot.data() || {};
  const tailor = tailorProfiles.get(data.tailorId) || null;
  return {
    id: snapshot.id,
    title: data.title || 'Untitled dress',
    price: Number(data.price ?? 0),
    currency: data.currency || 'GHS',
    photos: Array.isArray(data.photos) ? data.photos.filter(Boolean) : [],
    tailorName: tailor?.shopName || data.tailorName || 'Tailor shop',
    tailorId: data.tailorId || '',
    rating: Number(tailor?.rating ?? data.rating ?? 0),
    reviewCount: Number(tailor?.reviewCount ?? data.reviewCount ?? 0),
    category: data.category || 'Traditional',
    fabricType: data.fabricType || '',
    deliveryDays: data.deliveryDays || '',
    description: data.description || '',
    sizeOptions: Array.isArray(data.sizes) ? data.sizes : Array.isArray(data.sizeOptions) ? data.sizeOptions : [],
    isWishlisted: Boolean(data.isWishlisted),
    isAvailable: data.isAvailable !== false,
    isCustomAvailable: Boolean(data.allowCustomSizing ?? data.isCustomAvailable),
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

export function subscribeCustomerHomeFeed(callback) {
  const db = requireDb();
  const tailorProfiles = new Map();

  let dresses = [];
  let tailors = [];

  const emit = () => {
    const availableDresses = dresses
      .filter((dress) => dress.isAvailable)
      .sort((left, right) => toMillis(right.createdAt) - toMillis(left.createdAt));

    const featuredTailors = tailors.filter((tailor) => tailor.isVerified !== false);

    callback({
      dresses: availableDresses,
      tailors: featuredTailors,
    });
  };

  const unsubscribeTailors = onSnapshot(
    collection(db, 'tailorProfiles'),
    (snapshot) => {
      tailorProfiles.clear();
      tailors = snapshot.docs.map((item) => {
        const tailor = mapTailorProfile(item);
        tailorProfiles.set(tailor.id, tailor);
        return tailor;
      });
      dresses = dresses.map((dress) => mapDressDoc({ id: dress.id, data: () => dress }, tailorProfiles));
      emit();
    },
    (error) => {
      console.error('[customerFeed.service] tailorProfiles listener failed', { error });
      callback({ dresses, tailors: [] });
    },
  );

  const unsubscribeDresses = onSnapshot(
    collection(db, 'dresses'),
    (snapshot) => {
      dresses = snapshot.docs.map((item) => mapDressDoc(item, tailorProfiles));
      emit();
    },
    (error) => {
      console.error('[customerFeed.service] dresses listener failed', { error });
      callback({ dresses: [], tailors });
    },
  );

  return () => {
    unsubscribeTailors();
    unsubscribeDresses();
  };
}
