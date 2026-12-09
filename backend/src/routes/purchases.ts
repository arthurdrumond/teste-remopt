import { Router, type Request, type Response } from 'express';
import { Purchase, PurchaseItem, Product } from '../models/index.js';

const router = Router();

type PurchaseWithItems = Omit<Purchase, 'items'> & {
  items: (Omit<PurchaseItem, 'product'> & { product: Product })[];
};

router.get('/', async (_req: Request, res: Response) => {
  const purchases = (await Purchase.findAll({
    order: [
      ['createdAt', 'DESC'],
      ['id', 'DESC'],
      [{ model: PurchaseItem, as: 'items' }, 'id', 'ASC'],
    ],
    include: [
      {
        model: PurchaseItem,
        as: 'items',
        include: [{ model: Product, as: 'product' }],
      },
    ],
  })) as PurchaseWithItems[];

  res.json(
    purchases.map((purchase) => ({
      id: purchase.id,
      createdAt: purchase.createdAt,
      totalCents: purchase.totalCents,
      items: purchase.items.map((item) => ({
        productId: item.productId,
        name: item.product.name,
        quantity: item.quantity,
        unitPriceCents: item.unitPriceCents,
        subtotalCents: item.unitPriceCents * item.quantity,
      })),
    }))
  );
});

export default router;
