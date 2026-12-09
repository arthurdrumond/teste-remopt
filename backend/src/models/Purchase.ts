import { Model, DataTypes } from 'sequelize';
import type { Optional } from 'sequelize';
import { sequelize } from '../config/database.js';
import type { PurchaseItem } from './PurchaseItem.js';

interface PurchaseAttributes {
  id: number;
  totalCents: number;
  createdAt?: Date;
}

type PurchaseCreationAttributes = Optional<PurchaseAttributes, 'id' | 'createdAt'>;

export class Purchase extends Model<PurchaseAttributes, PurchaseCreationAttributes> implements PurchaseAttributes {
  declare id: number;
  declare totalCents: number;
  declare readonly createdAt: Date;
  declare items?: PurchaseItem[];
}

Purchase.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    totalCents: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'total_cents',
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: 'created_at',
    },
  },
  {
    sequelize,
    tableName: 'purchases',
    timestamps: true,
    updatedAt: false,
  }
);
