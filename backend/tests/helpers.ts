import { sequelize, Product } from '../src/models/index.js';
import { ensureConstraints } from '../src/db/constraints.js';
import type { Category } from '../src/categories.js';

const databaseName = sequelize.getDatabaseName();

if (!databaseName.endsWith('_test')) {
  throw new Error(
    `Os testes apagam todas as tabelas. Aponte DATABASE_URL para um banco cujo nome termine em "_test", não para "${databaseName}".`
  );
}

interface SeedProduct {
  name: string;
  category?: Category;
  priceCents: number;
  stock: number;
}

export async function resetDatabase(products: SeedProduct[] = []): Promise<Product[]> {
  await sequelize.sync({ force: true });
  await ensureConstraints();

  if (products.length === 0) {
    return [];
  }

  return Product.bulkCreate(
    products.map((product) => ({ category: 'mercearia' as const, ...product }))
  );
}
