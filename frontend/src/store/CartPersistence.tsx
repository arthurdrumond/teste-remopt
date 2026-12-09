import { useEffect } from 'react';
import type { CartItem } from '../lib/types';
import { hydrate } from './cartSlice';
import { selectCartItems, useAppDispatch, useAppSelector } from './index';

const STORAGE_KEY = 'mercado:cart';

function readSavedCart(): CartItem[] {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved ? (JSON.parse(saved) as CartItem[]) : [];
  } catch {
    window.localStorage.removeItem(STORAGE_KEY);
    return [];
  }
}

export default function CartPersistence() {
  const dispatch = useAppDispatch();
  const items = useAppSelector(selectCartItems);
  const hydrated = useAppSelector((state) => state.cart.hydrated);

  useEffect(() => {
    dispatch(hydrate(readSavedCart()));
  }, [dispatch]);

  useEffect(() => {
    if (hydrated) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    }
  }, [items, hydrated]);

  return null;
}
