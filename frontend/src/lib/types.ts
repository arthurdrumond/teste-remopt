export type Category = 'graos' | 'bebidas' | 'matinais' | 'padaria' | 'mercearia';

export interface Product {
  id: number;
  name: string;
  category: Category;
  priceCents: number;
  stock: number;
  available: boolean;
}

export interface PurchaseItem {
  productId: number;
  name: string;
  quantity: number;
  unitPriceCents: number;
  subtotalCents: number;
}

export interface Purchase {
  id: number;
  createdAt: string;
  totalCents: number;
  items: PurchaseItem[];
}

export interface CartItem {
  product: Product;
  quantity: number;
}
