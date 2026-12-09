import { useMemo } from 'react';
import type { Product } from '../lib/types';
import {
  addItem,
  clear,
  removeItem,
  syncProducts,
  updateQuantity,
} from '../store/cartSlice';
import {
  selectCartCount,
  selectCartItems,
  selectCartTotalCents,
  useAppDispatch,
  useAppSelector,
} from '../store';

export function useCart() {
  const dispatch = useAppDispatch();
  const items = useAppSelector(selectCartItems);
  const totalCents = useAppSelector(selectCartTotalCents);
  const count = useAppSelector(selectCartCount);

  const actions = useMemo(
    () => ({
      addItem: (product: Product, quantity: number) => dispatch(addItem({ product, quantity })),
      updateQuantity: (productId: number, quantity: number) =>
        dispatch(updateQuantity({ productId, quantity })),
      removeItem: (productId: number) => dispatch(removeItem(productId)),
      clear: () => dispatch(clear()),
      syncProducts: (products: Product[]) => dispatch(syncProducts(products)),
    }),
    [dispatch]
  );

  return { items, totalCents, count, ...actions };
}
