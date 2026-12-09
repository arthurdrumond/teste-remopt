import { Router } from 'express';
import { Op } from 'sequelize';
import { Product } from '../models';
import { asyncHandler } from '../errors';

const router = Router();

router.get('/', asyncHandler(async (req, res) => {
  const { search, page, pageSize } = req.query;

  const where = typeof search === 'string' && search.trim() !== ''
    ? { name: { [Op.iLike]: `%${search.trim()}%` } }
    : undefined;

  const pageNum = Math.max(parseInt(String(page ?? '1'), 10) || 1, 1);
  const sizeNum = Math.max(parseInt(String(pageSize ?? '50'), 10) || 50, 1);

  const products = await Product.findAll({
    where,
    order: [['id', 'ASC']],
    offset: (pageNum - 1) * sizeNum,
    limit: sizeNum,
  });

  res.json(
    products.map((p) => ({
      id: p.id,
      name: p.name,
      priceCents: p.priceCents,
      stock: p.stock,
      available: p.stock > 0,
    }))
  );
}));

export default router;
