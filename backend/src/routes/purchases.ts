import { Router, type Request, type Response } from 'express';
import { Purchase, PurchaseItem, Product } from '../models/index.js';
import { asyncHandler } from '../errors.js';

const router = Router();

router.get('/', asyncHandler(async (_req: Request, res: Response) => {
  const purchases = await Purchase.findAll({
    order: [['createdAt', 'DESC']],
    include: [
      {
        model: PurchaseItem,
        as: 'items',
        include: [{ model: Product }],
      },
    ],
  });

  res.json(
    purchases.map((p: any) => ({
      id: p.id,
      createdAt: p.createdAt,
      totalCents: p.totalCents,
      items: p.items.map((i: any) => ({
        productId: i.productId,
        name: i.Product.name,
        quantity: i.quantity,
        unitPriceCents: i.unitPriceCents,
      })),
    }))
  );
}));

export default router;
