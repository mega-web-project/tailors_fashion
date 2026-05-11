import { create } from 'zustand';

const initialOrders = [
  { id: 'tailor_order_1', status: 'pending' },
  { id: 'tailor_order_2', status: 'in_progress' },
  { id: 'tailor_order_3', status: 'pending' },
];

const getPendingOrdersCount = (orders) =>
  orders.filter((order) => ['pending', 'accepted', 'in_progress', 'shipped'].includes(order.status)).length;

export const useTailorStore = create((set, get) => ({
  shopName: 'StitchMarket Tailor Studio',
  orders: initialOrders,
  pendingOrdersCount: getPendingOrdersCount(initialOrders),
  setOrders: (next) =>
    set({
      orders: next,
      pendingOrdersCount: getPendingOrdersCount(next),
    }),
  refreshOrders: () =>
    set((state) => ({
      orders: [...state.orders],
      pendingOrdersCount: getPendingOrdersCount(state.orders),
    })),
  getOrderById: (orderId) => get().orders.find((order) => order.id === orderId),
}));

export default useTailorStore;
