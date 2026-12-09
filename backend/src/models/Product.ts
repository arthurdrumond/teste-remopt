import { Model, DataTypes } from 'sequelize';
import type { Optional } from 'sequelize';
import { sequelize } from '../config/database.js';
import { CATEGORIES, type Category } from '../categories.js';

interface ProductAttributes {
  id: number;
  name: string;
  category: Category;
  priceCents: number;
  stock: number;
  createdAt?: Date;
}

type ProductCreationAttributes = Optional<ProductAttributes, 'id' | 'createdAt'>;

export class Product extends Model<ProductAttributes, ProductCreationAttributes> implements ProductAttributes {
  declare id: number;
  declare name: string;
  declare category: Category;
  declare priceCents: number;
  declare stock: number;
  declare readonly createdAt: Date;
}

Product.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    category: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: { isIn: [[...CATEGORIES]] },
    },
    priceCents: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'price_cents',
      validate: { min: 1 },
    },
    stock: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      validate: { min: 0 },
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
    tableName: 'products',
    timestamps: true,
    updatedAt: false,
  }
);
