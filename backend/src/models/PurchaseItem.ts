import { Model, DataTypes } from 'sequelize';
import type { Optional } from 'sequelize';
import { sequelize } from '../config/database.js';
import type { Product } from './Product.js';

interface PurchaseItemAttributes {
  id: number;
  purchaseId: number;
  productId: number;
  quantity: number;
  unitPriceCents: number;
}

type PurchaseItemCreationAttributes = Optional<PurchaseItemAttributes, 'id'>;

export class PurchaseItem
  extends Model<PurchaseItemAttributes, PurchaseItemCreationAttributes>
  implements PurchaseItemAttributes
{
  declare id: number;
  declare purchaseId: number;
  declare productId: number;
  declare quantity: number;
  declare unitPriceCents: number;
  declare product?: Product;
}

PurchaseItem.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    purchaseId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'purchase_id',
    },
    productId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'product_id',
    },
    quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: { min: 1 },
    },
    unitPriceCents: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'unit_price_cents',
    },
  },
  {
    sequelize,
    tableName: 'purchase_items',
    timestamps: false,
  }
);
