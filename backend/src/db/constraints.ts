import { sequelize } from '../config/database.js';

export async function ensureConstraints(): Promise<void> {
  await sequelize.query(`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'products_stock_non_negative'
      ) THEN
        ALTER TABLE products
          ADD CONSTRAINT products_stock_non_negative CHECK (stock >= 0);
      END IF;
    END $$;
  `);
}
