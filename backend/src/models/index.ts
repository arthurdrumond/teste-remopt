import { sequelize } from '../config/database.js';
import { Product } from './Product.js';
import { Purchase } from './Purchase.js';
import { PurchaseItem } from './PurchaseItem.js';

Purchase.hasMany(PurchaseItem, { as: 'items', foreignKey: 'purchaseId' });
PurchaseItem.belongsTo(Purchase, { foreignKey: 'purchaseId' });

Product.hasMany(PurchaseItem, { foreignKey: 'productId' });
PurchaseItem.belongsTo(Product, { foreignKey: 'productId' });

export { sequelize, Product, Purchase, PurchaseItem };
