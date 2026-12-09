import type { Product, Purchase } from './types';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3333';

export class ApiError extends Error {
  status: number;
  productId: number | undefined;

  constructor(status: number, message: string, productId?: number) {
    super(message);
    this.status = status;
    this.productId = productId;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...init?.headers },
    });
  } catch {
    throw new ApiError(0, 'Não foi possível conectar à API. Verifique se o backend está rodando.');
  }

  const body = await response.json().catch(() => null);

  if (!response.ok) {
    const message = typeof body?.error === 'string' ? body.error : 'Erro inesperado na API';
    throw new ApiError(response.status, message, body?.productId);
  }

  return body as T;
}

export function fetchProducts(search?: string): Promise<Product[]> {
  const query = search ? `?search=${encodeURIComponent(search)}` : '';
  return request<Product[]>(`/products${query}`);
}

export function fetchPurchases(): Promise<Purchase[]> {
  return request<Purchase[]>('/purchases');
}

export function checkout(items: { productId: number; quantity: number }[]): Promise<Purchase> {
  return request<Purchase>('/checkout', {
    method: 'POST',
    body: JSON.stringify({ items }),
  });
}
