import { create } from 'zustand';

import type { CartItem } from '@/src/types/domain';

interface CartState {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  subtotal: () => number;
  itemCount: () => number;
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  addItem: (item) =>
    set((state) => {
      const existing = state.items.find((current) => current.productId === item.productId);
      if (existing) {
        return {
          items: state.items.map((current) =>
            current.productId === item.productId
              ? { ...current, quantity: current.quantity + item.quantity }
              : current,
          ),
        };
      }

      return { items: [...state.items, item] };
    }),
  removeItem: (productId) => set((state) => ({ items: state.items.filter((item) => item.productId !== productId) })),
  updateQuantity: (productId, quantity) =>
    set((state) => ({
      items: state.items
        .map((item) => (item.productId === productId ? { ...item, quantity: Math.max(1, quantity) } : item))
        .filter((item) => item.quantity > 0),
    })),
  clearCart: () => set({ items: [] }),
  subtotal: () => (Array.isArray(get().items) ? get().items : []).reduce((sum, item) => sum + item.price * item.quantity, 0),
  itemCount: () => (Array.isArray(get().items) ? get().items : []).reduce((sum, item) => sum + item.quantity, 0),
}));
