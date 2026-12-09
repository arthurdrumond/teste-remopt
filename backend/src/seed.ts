import { Product } from './models/index.js';
import type { Category } from './categories.js';

const SEED_PRODUCTS: { name: string; category: Category; priceCents: number; stock: number }[] = [
  { name: 'Arroz 5kg', category: 'graos', priceCents: 2990, stock: 12 },
  { name: 'Feijão 1kg', category: 'graos', priceCents: 890, stock: 20 },
  { name: 'Café 500g', category: 'matinais', priceCents: 1850, stock: 0 },
  { name: 'Açúcar 1kg', category: 'mercearia', priceCents: 650, stock: 30 },
  { name: 'Óleo de Soja 900ml', category: 'mercearia', priceCents: 990, stock: 25 },
  { name: 'Leite Integral 1L', category: 'matinais', priceCents: 480, stock: 40 },
  { name: 'Macarrão 500g', category: 'graos', priceCents: 390, stock: 18 },
  { name: 'Sal 1kg', category: 'mercearia', priceCents: 250, stock: 50 },
  { name: 'Farinha de Trigo 1kg', category: 'padaria', priceCents: 550, stock: 15 },
  { name: 'Manteiga 200g', category: 'matinais', priceCents: 1290, stock: 8 },
  { name: 'Refrigerante 2L', category: 'bebidas', priceCents: 899, stock: 10 },
  { name: 'Biscoito Recheado', category: 'padaria', priceCents: 320, stock: 0 },
];

export async function seedIfEmpty(): Promise<void> {
  const count = await Product.count();
  if (count === 0) {
    await Product.bulkCreate(SEED_PRODUCTS);
  }
}