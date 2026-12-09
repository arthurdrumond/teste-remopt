import { Product } from './models/index.js';

const SEED_PRODUCTS = [
  { name: 'Arroz 5kg', priceCents: 2990, stock: 12 },
  { name: 'Feijão 1kg', priceCents: 890, stock: 20 },
  { name: 'Café 500g', priceCents: 1850, stock: 0 },
  { name: 'Açúcar 1kg', priceCents: 650, stock: 30 },
  { name: 'Óleo de Soja 900ml', priceCents: 990, stock: 25 },
  { name: 'Leite Integral 1L', priceCents: 480, stock: 40 },
  { name: 'Macarrão 500g', priceCents: 390, stock: 18 },
  { name: 'Sal 1kg', priceCents: 250, stock: 50 },
  { name: 'Farinha de Trigo 1kg', priceCents: 550, stock: 15 },
  { name: 'Manteiga 200g', priceCents: 1290, stock: 8 },
  { name: 'Refrigerante 2L', priceCents: 899, stock: 10 },
  { name: 'Biscoito Recheado', priceCents: 320, stock: 0 },
];

export async function seedIfEmpty(): Promise<void> {
  const count = await Product.count();
  if (count === 0) {
    await Product.bulkCreate(SEED_PRODUCTS);
  }
}