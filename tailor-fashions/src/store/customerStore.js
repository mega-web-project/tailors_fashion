import { create } from 'zustand';

import { updateCustomerWishlist } from '@/src/services/customer-data.service';

const customerName = 'Amina';
const customerId = null;
const customerPhotoURL = null;

const dresses = [
  {
    id: 'dress_1',
    title: 'Golden Ankara Wrap Dress',
    price: 1280,
    currency: 'GHS',
    photos: [
      'https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1200&q=80',
    ],
    tailorName: 'Maison Atelier',
    tailorId: 'tailor_1',
    rating: 4.9,
    reviewCount: 124,
    category: 'Ankara',
    fabricType: 'Ankara cotton',
    deliveryDays: '7–14 days',
    description: 'A sculpted wrap silhouette with warm gold accents for evening occasions.',
    sizeOptions: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    isWishlisted: true,
    isAvailable: true,
    isCustomAvailable: true,
    createdAt: '2026-05-08T10:00:00Z',
  },
  {
    id: 'dress_2',
    title: 'Bridal Pearl Corset Gown',
    price: 3850,
    currency: 'GHS',
    photos: [
      'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1495385794356-15371f348c31?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=1200&q=80',
    ],
    tailorName: 'Royal Stitch House',
    tailorId: 'tailor_2',
    rating: 5.0,
    reviewCount: 88,
    category: 'Bridal',
    fabricType: 'Silk satin',
    deliveryDays: '10–18 days',
    description: 'Clean corsetry, pearl handwork, and a dramatic editorial train.',
    sizeOptions: ['S', 'M', 'L', 'XL'],
    isWishlisted: false,
    isAvailable: true,
    isCustomAvailable: true,
    createdAt: '2026-05-09T10:00:00Z',
  },
  {
    id: 'dress_3',
    title: 'Corporate Linen Set',
    price: 890,
    currency: 'GHS',
    photos: [
      'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1200&q=80',
    ],
    tailorName: 'Urban Stitch Co.',
    tailorId: 'tailor_3',
    rating: 4.7,
    reviewCount: 42,
    category: 'Corporate',
    fabricType: 'Italian linen',
    deliveryDays: '5–9 days',
    description: 'Minimal tailoring, breathable fabric, and a polished modern silhouette.',
    sizeOptions: ['S', 'M', 'L', 'XL'],
    isWishlisted: false,
    isAvailable: true,
    isCustomAvailable: false,
    createdAt: '2026-05-10T10:00:00Z',
  },
  {
    id: 'dress_4',
    title: 'Kente Heritage Gown',
    price: 2100,
    currency: 'GHS',
    photos: [
      'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=1200&q=80',
    ],
    tailorName: 'Aso Gold Studio',
    tailorId: 'tailor_4',
    rating: 4.8,
    reviewCount: 65,
    category: 'Traditional',
    fabricType: 'Kente weave',
    deliveryDays: '8–16 days',
    description: 'A luxury heritage piece with refined structure and formal detailing.',
    sizeOptions: ['XS', 'S', 'M', 'L'],
    isWishlisted: false,
    isAvailable: true,
    isCustomAvailable: true,
    createdAt: '2026-05-10T10:30:00Z',
  },
  {
    id: 'dress_5',
    title: 'Casual Satin Slip',
    price: 640,
    currency: 'GHS',
    photos: [
      'https://images.unsplash.com/photo-1507680434567-5739c80be1ac?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=1200&q=80',
    ],
    tailorName: 'Naija Muse',
    tailorId: 'tailor_5',
    rating: 4.6,
    reviewCount: 31,
    category: 'Casual',
    fabricType: 'Satin blend',
    deliveryDays: '4–7 days',
    description: 'Soft, fluid, and made for day-to-night styling.',
    sizeOptions: ['XS', 'S', 'M', 'L', 'XL'],
    isWishlisted: false,
    isAvailable: true,
    isCustomAvailable: false,
    createdAt: '2026-05-08T13:00:00Z',
  },
  {
    id: 'dress_6',
    title: 'Maternity Breeze Dress',
    price: 720,
    currency: 'GHS',
    photos: [
      'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1507680434567-5739c80be1ac?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1495385794356-15371f348c31?auto=format&fit=crop&w=1200&q=80',
    ],
    tailorName: 'Soft Thread Studio',
    tailorId: 'tailor_6',
    rating: 4.8,
    reviewCount: 22,
    category: 'Maternity',
    fabricType: 'Cotton voile',
    deliveryDays: '5–10 days',
    description: 'Relaxed fit with a premium finish and elegant drape.',
    sizeOptions: ['S', 'M', 'L', 'XL'],
    isWishlisted: false,
    isAvailable: true,
    isCustomAvailable: false,
    createdAt: '2026-05-09T17:00:00Z',
  },
];

const tailors = [
  {
    id: 'tailor_1',
    shopName: 'Maison Atelier',
    specialties: ['Bridal', 'Custom tailoring'],
    rating: 4.9,
    reviewCount: 128,
    isVerified: true,
    avatarImage: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=800&q=80',
    coverImage: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1200&q=80',
    portfolioImages: dresses.slice(0, 3).map((item) => item.photos[0]),
    location: 'Lagos, Nigeria',
    experienceYears: 3,
  },
  {
    id: 'tailor_2',
    shopName: 'Royal Stitch House',
    specialties: ['Menswear', 'Formal'],
    rating: 4.8,
    reviewCount: 96,
    isVerified: true,
    avatarImage: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&q=80',
    coverImage: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1200&q=80',
    portfolioImages: dresses.slice(1, 4).map((item) => item.photos[0]),
    location: 'Accra, Ghana',
    experienceYears: 4,
  },
  {
    id: 'tailor_3',
    shopName: 'Urban Stitch Co.',
    specialties: ['Corporate', 'Ready-made'],
    rating: 4.7,
    reviewCount: 72,
    isVerified: false,
    avatarImage: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80',
    coverImage: 'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?auto=format&fit=crop&w=1200&q=80',
    portfolioImages: dresses.slice(2, 5).map((item) => item.photos[0]),
    location: 'Abuja, Nigeria',
    experienceYears: 2,
  },
  {
    id: 'tailor_4',
    shopName: 'Aso Gold Studio',
    specialties: ['Traditional', 'Occasion wear'],
    rating: 4.8,
    reviewCount: 65,
    isVerified: true,
    avatarImage: 'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?auto=format&fit=crop&w=800&q=80',
    coverImage: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1200&q=80',
    portfolioImages: dresses.slice(3, 6).map((item) => item.photos[0]),
    location: 'Kumasi, Ghana',
    experienceYears: 5,
  },
];

const orders = [
  {
    id: 'order_1001',
    dressTitle: 'Golden Ankara Wrap Dress',
    tailorName: 'Maison Atelier',
    status: 'pending',
    totalAmount: 1280,
    createdAt: '2 mins ago',
    progress: 10,
    step: 1,
    statusMessage: 'Order received',
    thumbnail: dresses[0].photos[0],
  },
  {
    id: 'order_1002',
    dressTitle: 'Bridal Pearl Corset Gown',
    tailorName: 'Royal Stitch House',
    status: 'in_progress',
    totalAmount: 3850,
    createdAt: 'Yesterday',
    progress: 60,
    step: 3,
    statusMessage: 'Tailoring in progress',
    thumbnail: dresses[1].photos[0],
  },
  {
    id: 'order_1003',
    dressTitle: 'Corporate Linen Set',
    tailorName: 'Urban Stitch Co.',
    status: 'completed',
    totalAmount: 890,
    createdAt: 'Last week',
    progress: 100,
    step: 5,
    statusMessage: 'Delivered successfully',
    thumbnail: dresses[2].photos[0],
  },
];

const measurementProfiles = [
  {
    id: 'measure_1',
    label: 'Default fit',
    bust: 96,
    waist: 78,
    hips: 104,
    inseam: 79,
    shoulder: 41,
    height: 168,
    notes: 'Primary profile used for most orders.',
  },
  {
    id: 'measure_2',
    label: 'Occasion wear',
    bust: 100,
    waist: 80,
    hips: 106,
    inseam: 81,
    shoulder: 42,
    height: 168,
    notes: 'Used for formal and fitted silhouettes.',
  },
];

const reviews = [
  {
    reviewerName: 'Chioma E.',
    rating: 5,
    comment: 'The tailoring was perfect and the finish felt truly luxury.',
    createdAt: '2 days ago',
  },
  {
    reviewerName: 'Nana K.',
    rating: 4,
    comment: 'Beautiful fabric, on-time delivery, and very responsive support.',
    createdAt: '1 week ago',
  },
];

const notifications = [
  { id: 'notif_1', title: 'Order update', body: 'Your bridal gown is now in progress.', time: '2h ago' },
  { id: 'notif_2', title: 'New message', body: 'Royal Stitch House replied to your note.', time: '5h ago' },
  { id: 'notif_3', title: 'Delivery scheduled', body: 'Corporate Linen Set will arrive tomorrow.', time: 'Yesterday' },
];

const messagesByOrderId = {
  order_1002: [
    { id: 'm1', sender: 'tailor', text: 'Hi Amina, we have cut the bodice and will share a preview tomorrow.', createdAt: '09:10' },
    { id: 'm2', sender: 'customer', text: 'Perfect, please keep the neckline slightly softer.', createdAt: '09:14' },
    { id: 'm3', sender: 'tailor', text: 'Absolutely, we will adjust the neckline and update you here.', createdAt: '09:20' },
  ],
};

const conversations = [
  {
    id: 'order_1002',
    tailorId: 'tailor_2',
    customerId: 'customer_amina',
    orderNumber: '1002',
    tailorName: 'Royal Stitch House',
    lastMessage: 'Absolutely, we will adjust the neckline and update you here.',
    unreadCountCustomer: 1,
    unreadCountVendor: 0,
    time: '09:20',
    dressTitle: 'Bridal Pearl Corset Gown',
  },
  {
    id: 'order_1003',
    tailorId: 'tailor_3',
    customerId: 'customer_amina',
    orderNumber: '1003',
    tailorName: 'Urban Stitch Co.',
    lastMessage: 'Your delivery has been scheduled for Thursday.',
    unreadCountCustomer: 0,
    unreadCountVendor: 0,
    time: 'Yesterday',
    dressTitle: 'Corporate Linen Set',
  },
];

const defaultSearchResults = dresses;

export const useCustomerStore = create((set, get) => ({
  customerName,
  customerId,
  customerPhotoURL,
  dresses,
  featuredTailors: tailors,
  selectedCategory: 'All styles',
  isHydrated: false,
  setCustomerIdentity: ({ customerId: nextCustomerId, customerName: nextCustomerName, customerPhotoURL: nextPhotoURL } = {}) =>
    set((state) => ({
      customerId: nextCustomerId ?? state.customerId,
      customerName: nextCustomerName ?? state.customerName,
      customerPhotoURL: nextPhotoURL ?? state.customerPhotoURL,
    })),
  setMarketplaceFeed: ({ dresses: nextDresses, tailors: nextTailors } = {}) =>
    set((state) => ({
      dresses: Array.isArray(nextDresses) ? nextDresses : state.dresses,
      featuredTailors: Array.isArray(nextTailors) ? nextTailors : state.featuredTailors,
      isHydrated: true,
    })),
  setSelectedCategory: (category) => set({ selectedCategory: category }),
  setDresses: (next) => set({ dresses: next }),
  setTailors: (next) => set({ featuredTailors: next }),
  setOrders: (next) =>
    set({
      orders: next,
      activeOrdersCount: next.filter((order) => ['pending', 'accepted', 'in_progress', 'shipped'].includes(order.status)).length,
    }),
  updateOrderStatusLocal: (orderId, status, extra = {}) =>
    set((state) => {
      const nextOrders = state.orders.map((order) =>
        order.id === orderId ? { ...order, status, ...extra } : order,
      );

      return {
        orders: nextOrders,
        activeOrdersCount: nextOrders.filter((order) => ['pending', 'accepted', 'in_progress', 'shipped'].includes(order.status)).length,
      };
    }),
  setMeasurementProfiles: (next) =>
    set({
      measurementProfiles: Array.isArray(next) ? next : [],
      selectedMeasurementProfile: Array.isArray(next) && next.length > 0 ? next[0] : null,
    }),
  setReviews: (next) => set({ reviews: Array.isArray(next) ? next : [] }),
  setNotifications: (next) => set({ notifications: Array.isArray(next) ? next : [] }),
  setConversations: (next) => set({ conversations: Array.isArray(next) ? next : [] }),
  resetCustomerData: () =>
    set({
      customerName,
      customerId,
      customerPhotoURL,
      dresses,
      featuredTailors: tailors,
      selectedCategory: 'All styles',
      isHydrated: false,
      searchQuery: '',
      searchResults: defaultSearchResults,
      activeFilters: {},
      orders,
      activeOrdersCount: orders.filter((order) => ['pending', 'accepted', 'in_progress', 'shipped'].includes(order.status)).length,
      measurementProfiles,
      selectedMeasurementProfile: measurementProfiles[0],
      wishlist: ['dress_1'],
      reviews,
      notifications,
      conversations,
    }),
  refreshFeed: () => set((state) => ({ dresses: [...state.dresses], featuredTailors: [...state.featuredTailors] })),

  searchQuery: '',
  searchResults: defaultSearchResults,
  activeFilters: {},
  setSearchQuery: (query) => set({ searchQuery: query }),
  setSearchResults: (results) => set({ searchResults: results }),
  setFilters: (filters) => set({ activeFilters: filters }),

  orders,
  activeOrdersCount: orders.filter((order) => ['pending', 'accepted', 'in_progress', 'shipped'].includes(order.status)).length,

  measurementProfiles,
  selectedMeasurementProfile: measurementProfiles[0],
  setSelectedProfile: (profile) => set({ selectedMeasurementProfile: profile }),

  wishlist: ['dress_1'],
  setWishlist: (next) => set({ wishlist: Array.isArray(next) ? next : [] }),
  toggleWishlist: async (dressId) => {
    const nextWishlist = get().wishlist.includes(dressId)
      ? get().wishlist.filter((id) => id !== dressId)
      : [...get().wishlist, dressId];

    set({ wishlist: nextWishlist });

    try {
      await updateCustomerWishlist(get().customerId, nextWishlist);
    } catch {
      // Keep the local optimistic update if Firestore is unavailable.
    }
  },

  reviews,
  notifications,
  conversations,
  messagesByOrderId,
  setConversationMessages: (orderId, messages) =>
    set((state) => ({
      messagesByOrderId: {
        ...state.messagesByOrderId,
        [orderId]: messages,
      },
    })),

  getDressById: (dressId) => get().dresses.find((dress) => dress.id === dressId),
  getTailorById: (tailorId) => get().featuredTailors.find((tailor) => tailor.id === tailorId),
  getOrderById: (orderId) => get().orders.find((order) => order.id === orderId),
}));

export default useCustomerStore;
