import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { sequelize, Product, Purchase, PurchaseItem } from '../models/index.js';
import { AppError } from '../errors.js';

const router = Router();

const positiveInteger = (field: string) =>
  z
    .number({ error: `${field} deve ser um número` })
    .int({ error: `${field} deve ser um número inteiro` })
    .positive({ error: `${field} deve ser maior que zero` });

const cartItemsSchema = z
  .array(
    z.object({
      productId: positiveInteger('O id do produto'),
      quantity: positiveInteger('A quantidade'),
    }),
    { error: 'O corpo precisa de uma lista de itens' }
  )
  .min(1, { error: 'O carrinho não pode estar vazio' })
  .transform((items) => {
    const quantityByProduct = new Map<number, number>();

    for (const item of items) {
      const current = quantityByProduct.get(item.productId) ?? 0;
      quantityByProduct.set(item.productId, current + item.quantity);
    }

    return [...quantityByProduct]
      .map(([productId, quantity]) => ({ productId, quantity }))
      .sort((a, b) => a.productId - b.productId);
  });

const checkoutSchema = z.object(
  { items: cartItemsSchema },
  { error: 'O corpo precisa ser um objeto com a lista de itens' }
);

interface CheckoutItem {
  productId: number;
  name: string;
  quantity: number;
  unitPriceCents: number;
  subtotalCents: number;
}

router.post('/', async (req: Request, res: Response) => {
  const parsed = checkoutSchema.safeParse(req.body);

  if (!parsed.success) {
    const [issue] = parsed.error.issues;
    throw new AppError(400, `Dados inválidos: ${issue?.message ?? 'verifique os itens do carrinho'}`);
  }

  const { items } = parsed.data;

  const purchase = await sequelize.transaction(async (t) => {
    const products = await Product.findAll({
      where: { id: items.map((item) => item.productId) },
      order: [['id', 'ASC']],
      lock: t.LOCK.UPDATE,
      transaction: t,
    });

    const productsById = new Map(products.map((product) => [product.id, product]));

    const checkoutItems: CheckoutItem[] = items.map((item) => {
      const product = productsById.get(item.productId);

      if (!product) {
        throw new AppError(400, `Produto com id ${item.productId} não encontrado`);
      }

      if (product.stock < item.quantity) {
        throw new AppError(409, `Estoque insuficiente para "${product.name}"`, {
          productId: product.id,
          requested: item.quantity,
          available: product.stock,
        });
      }

      return {
        productId: product.id,
        name: product.name,
        quantity: item.quantity,
        unitPriceCents: product.priceCents,
        subtotalCents: product.priceCents * item.quantity,
      };
    });

    const totalCents = checkoutItems.reduce((total, item) => total + item.subtotalCents, 0);

    for (const item of checkoutItems) {
      await Product.decrement('stock', {
        by: item.quantity,
        where: { id: item.productId },
        transaction: t,
      });
    }

    const created = await Purchase.create({ totalCents }, { transaction: t });

    await PurchaseItem.bulkCreate(
      checkoutItems.map((item) => ({
        purchaseId: created.id,
        productId: item.productId,
        productName: item.name,
        quantity: item.quantity,
        unitPriceCents: item.unitPriceCents,
      })),
      { transaction: t }
    );

    return {
      id: created.id,
      createdAt: created.createdAt,
      totalCents,
      items: checkoutItems,
    };
  });

  res.status(201).json(purchase);
});

export default router;
