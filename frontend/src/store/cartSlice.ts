import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { CartItem, Product } from '../lib/types';

interface CartState {
  items: CartItem[];
  hydrated: boolean;
}

const initialState: CartState = {
  items: [],
  hydrated: false,
};

function clamp(quantity: number, stock: number): number {
  return Math.min(Math.max(quantity, 0), stock);
}

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    hydrate(state, action: PayloadAction<CartItem[]>) {
      state.items = action.payload;
      state.hydrated = true;
    },

    addItem(state, action: PayloadAction<{ product: Product; quantity: number }>) {
      const { product, quantity } = action.payload;
      const existing = state.items.find((item) => item.product.id === product.id);

      if (existing) {
        existing.product = product;
        existing.quantity = clamp(existing.quantity + quantity, product.stock);
        return;
      }

      const added = clamp(quantity, product.stock);
      if (added > 0) {
        state.items.push({ product, quantity: added });
      }
    },

    updateQuantity(state, action: PayloadAction<{ productId: number; quantity: number }>) {
      const item = state.items.find((entry) => entry.product.id === action.payload.productId);

      if (item) {
        item.quantity = clamp(Math.max(action.payload.quantity, 1), item.product.stock);
      }
    },

    removeItem(state, action: PayloadAction<number>) {
      state.items = state.items.filter((item) => item.product.id !== action.payload);
    },

    clear(state) {
      state.items = [];
    },

    syncProducts(state, action: PayloadAction<Product[]>) {
      const byId = new Map(action.payload.map((product) => [product.id, product]));

      state.items = state.items
        .map((item) => {
          const fresh = byId.get(item.product.id);
          return fresh ? { product: fresh, quantity: clamp(item.quantity, fresh.stock) } : item;
        })
        .filter((item) => item.quantity > 0);
    },
  },
});

export const { hydrate, addItem, updateQuantity, removeItem, clear, syncProducts } =
  cartSlice.actions;

export default cartSlice.reducer;
