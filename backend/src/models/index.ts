import { sequelize } from '../config/database.js';
import { Product } from './Product.js';
import { Purchase } from './Purchase.js';
import { PurchaseItem } from './PurchaseItem.js';

Purchase.hasMany(PurchaseItem, { as: 'items', foreignKey: 'purchaseId' });
PurchaseItem.belongsTo(Purchase, { as: 'purchase', foreignKey: 'purchaseId' });

Product.hasMany(PurchaseItem, { as: 'purchaseItems', foreignKey: 'productId' });
PurchaseItem.belongsTo(Product, { as: 'product', foreignKey: 'productId' });

export { sequelize, Product, Purchase, PurchaseItem };
