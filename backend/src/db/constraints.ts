import { sequelize } from '../config/database.js';

// Sequelize validators run in the application, so they are bypassed by
// decrement() and by any raw update. The CHECK is the last line of defence
// that makes overselling impossible, even outside this codebase.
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
