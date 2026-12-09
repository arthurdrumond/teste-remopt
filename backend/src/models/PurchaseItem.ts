import { Model, DataTypes } from 'sequelize';
import type { Optional } from 'sequelize';
import { sequelize } from '../config/database.js';

interface PurchaseItemAttributes {
  id: number;
  purchaseId: number;
  productId: number;
  productName: string;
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
  declare productName: string;
  declare quantity: number;
  declare unitPriceCents: number;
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
    productName: {
      type: DataTypes.STRING,
      allowNull: false,
      field: 'product_name',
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
