import { create } from 'zustand';

export const useVendorStore = create((set) => ({
  tailorProfile: null,
  setTailorProfile: (p) => set({ tailorProfile: p }),

  listings: [],
  setListings: (l) => set({ listings: l }),
  toggleListingAvailability: (dressId) =>
    set((state) => ({
      listings: state.listings.map((listing) =>
        listing.id === dressId ? { ...listing, isAvailable: !listing.isAvailable } : listing,
      ),
    })),

  orders: [],
  pendingOrdersCount: 0,
  setOrders: (orders) =>
    set({
      orders,
      pendingOrdersCount: orders.filter((order) =>
        ['pending', 'accepted', 'in_progress', 'shipped'].includes(order.status),
      ).length,
    }),
  updateOrderStatusLocal: (orderId, status, extra = {}) =>
    set((state) => ({
      orders: state.orders.map((order) =>
        order.id === orderId ? { ...order, status, ...extra } : order,
      ),
      pendingOrdersCount: state.orders
        .map((order) =>
          order.id === orderId ? { ...order, status, ...extra } : order,
        )
        .filter((order) => ['pending', 'accepted', 'in_progress', 'shipped'].includes(order.status))
        .length,
    })),

  wallet: { balance: 0, pendingBalance: 0, currency: 'GHS' },
  transactions: [],
  setWallet: (w) => set({ wallet: w }),
  setTransactions: (t) => set({ transactions: Array.isArray(t) ? t : [] }),

  unreadNotifications: 0,
  setUnreadNotifications: (n) => set({ unreadNotifications: n }),

  activeOrdersTab: 'All',
  setActiveOrdersTab: (tab) => set({ activeOrdersTab: tab }),
  activeWalletTab: 'All',
  setActiveWalletTab: (tab) => set({ activeWalletTab: tab }),
}));

export const useTailorStore = useVendorStore;

export default useVendorStore;
