import { Router, type Request, type Response } from 'express';
import { Op } from 'sequelize';
import { z } from 'zod';
import { Product } from '../models/index.js';
import { AppError } from '../errors.js';

const router = Router();

const MAX_PAGE_SIZE = 100;

const productsQuerySchema = z.object({
  search: z.string({ error: 'search deve aparecer uma vez só' }).trim().optional(),
  page: z.coerce
    .number({ error: 'page deve ser um número' })
    .int({ error: 'page deve ser um número inteiro' })
    .min(1, { error: 'page deve ser maior que zero' })
    .default(1),
  pageSize: z.coerce
    .number({ error: 'pageSize deve ser um número' })
    .int({ error: 'pageSize deve ser um número inteiro' })
    .min(1, { error: 'pageSize deve ser maior que zero' })
    .max(MAX_PAGE_SIZE, { error: `pageSize deve ser no máximo ${MAX_PAGE_SIZE}` })
    .default(50),
});

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}

router.get('/', async (req: Request, res: Response) => {
  const parsed = productsQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    const [issue] = parsed.error.issues;
    throw new AppError(400, `Parâmetros inválidos: ${issue?.message ?? 'verifique a busca'}`);
  }

  const { search, page, pageSize } = parsed.data;

  const products = await Product.findAll({
    ...(search ? { where: { name: { [Op.iLike]: `%${escapeLikePattern(search)}%` } } } : {}),
    order: [['id', 'ASC']],
    offset: (page - 1) * pageSize,
    limit: pageSize,
  });

  res.json(
    products.map((product) => ({
      id: product.id,
      name: product.name,
      category: product.category,
      priceCents: product.priceCents,
      stock: product.stock,
      available: product.stock > 0,
    }))
  );
});

export default router;
