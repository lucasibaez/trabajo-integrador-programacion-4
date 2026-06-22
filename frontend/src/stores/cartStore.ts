import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type CartItem = {
  producto_id: number;
  nombre: string;
  precio: number;
  cantidad: number;
  ingredientes: number[];
};

type CartState = {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  removeItem: (id: number) => void;
  updateQuantity: (id: number, cantidad: number) => void;
  clearCart: () => void;
  subtotal: () => number;
  totalItems: () => number;
};

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],

      addItem: (item) => {
        const current = get().items;
        const exists = current.find((i) => i.producto_id === item.producto_id);
        
        if (exists) {
          set({
            items: current.map((i) =>
              i.producto_id === item.producto_id
                ? { ...i, cantidad: i.cantidad + item.cantidad }
                : i
            ),
          });
        } else {
          set({ items: [...current, item] });
        }
      },

      removeItem: (id) => {
        set({ items: get().items.filter((i) => i.producto_id !== id) });
      },

      updateQuantity: (id, cantidad) => {
        if (cantidad <= 0) {
          get().removeItem(id);
        } else {
          set({
            items: get().items.map((i) =>
              i.producto_id === id ? { ...i, cantidad } : i
            ),
          });
        }
      },

      clearCart: () => set({ items: [] }),

      subtotal: () => {
        return get().items.reduce((acc, i) => acc + i.precio * i.cantidad, 0);
      },

      totalItems: () => {
        return get().items.reduce((acc, i) => acc + i.cantidad, 0);
      },
    }),
    {
      name: 'cart-storage',
    }
  )
);