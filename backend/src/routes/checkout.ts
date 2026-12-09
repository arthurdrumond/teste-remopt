import { Router } from 'express';
import { z } from 'zod';
import { sequelize, Product, Purchase, PurchaseItem } from '../models/index.js';
import { AppError } from '../errors.js';

const router = Router();

const checkoutSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.number().int().positive(),
        quantity: z.number().int().positive(),
      })
    )
    .min(1, 'O carrinho não pode estar vazio'),
});

interface ResultItem {
  productId: number;
  name: string;
  quantity: number;
  unitPriceCents: number;
  subtotalCents: number;
}

router.post('/', async (req, res, next) => {
  let payload: z.infer<typeof checkoutSchema>;
  try {
    payload = checkoutSchema.parse(req.body);
  } catch {
    return res.status(400).json({ error: 'Dados inválidos: verifique os itens do carrinho' });
  }

  const t = await sequelize.transaction();
  try {
    const resultItems: ResultItem[] = [];
    let totalCents = 0;

    for (const item of payload.items) {
      const product = await Product.findByPk(item.productId, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });

      if (!product) {
        throw new AppError(400, `Produto com id ${item.productId} não encontrado`);
      }

      if (product.stock < item.quantity) {
        throw new AppError(409, `Estoque insuficiente para "${product.name}"`, {
          productId: product.id,
        });
      }

      product.stock -= item.quantity;
      await product.save({ transaction: t });

      const subtotalCents = product.priceCents * item.quantity;
      totalCents += subtotalCents;

      resultItems.push({
        productId: product.id,
        name: product.name,
        quantity: item.quantity,
        unitPriceCents: product.priceCents,
        subtotalCents,
      });
    }

    const purchase = await Purchase.create({ totalCents }, { transaction: t });

    await PurchaseItem.bulkCreate(
      resultItems.map((i) => ({
        purchaseId: purchase.id,
        productId: i.productId,
        quantity: i.quantity,
        unitPriceCents: i.unitPriceCents,
      })),
      { transaction: t }
    );

    await t.commit();

    return res.status(201).json({
      id: purchase.id,
      createdAt: purchase.createdAt,
      totalCents,
      items: resultItems,
    });
  } catch (err) {
    await t.rollback();

    if (err instanceof AppError) {
      return res.status(err.statusCode).json({ error: err.message, ...(err.payload ?? {}) });
    }

    return next(err);
  }
});

export default router;
