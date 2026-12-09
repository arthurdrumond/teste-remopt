import { afterAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { sequelize } from '../src/models/index.js';
import { resetDatabase } from './helpers.js';

afterAll(async () => {
  await sequelize.close();
});

describe('GET /purchases', () => {
  it('lista o histórico com data, total e itens', async () => {
    const [arroz, feijao] = await resetDatabase([
      { name: 'Arroz 5kg', priceCents: 2990, stock: 10 },
      { name: 'Feijão 1kg', priceCents: 890, stock: 10 },
    ]);

    await request(app)
      .post('/checkout')
      .send({
        items: [
          { productId: arroz!.id, quantity: 2 },
          { productId: feijao!.id, quantity: 1 },
        ],
      })
      .expect(201);

    const response = await request(app).get('/purchases');

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(1);

    const [purchase] = response.body;
    expect(purchase.totalCents).toBe(2990 * 2 + 890);
    expect(purchase.createdAt).toBeDefined();
    expect(purchase.items).toHaveLength(2);
    expect(purchase.items[0]).toMatchObject({
      name: 'Arroz 5kg',
      quantity: 2,
      unitPriceCents: 2990,
      subtotalCents: 5980,
    });
  });

  it('mantém preço e nome da compra mesmo depois de o produto mudar', async () => {
    const [arroz] = await resetDatabase([{ name: 'Arroz 5kg', priceCents: 2990, stock: 10 }]);

    await request(app)
      .post('/checkout')
      .send({ items: [{ productId: arroz!.id, quantity: 1 }] })
      .expect(201);

    arroz!.priceCents = 5000;
    arroz!.name = 'Arroz Integral 5kg';
    await arroz!.save();

    const response = await request(app).get('/purchases');

    expect(response.body[0].items[0].unitPriceCents).toBe(2990);
    expect(response.body[0].items[0].name).toBe('Arroz 5kg');
    expect(response.body[0].totalCents).toBe(2990);
  });

  it('ordena da compra mais recente para a mais antiga', async () => {
    const [arroz] = await resetDatabase([{ name: 'Arroz 5kg', priceCents: 2990, stock: 10 }]);

    const primeira = await request(app)
      .post('/checkout')
      .send({ items: [{ productId: arroz!.id, quantity: 1 }] })
      .expect(201);

    const segunda = await request(app)
      .post('/checkout')
      .send({ items: [{ productId: arroz!.id, quantity: 2 }] })
      .expect(201);

    const response = await request(app).get('/purchases');

    expect(response.body.map((purchase: { id: number }) => purchase.id)).toEqual([
      segunda.body.id,
      primeira.body.id,
    ]);
  });

  it('devolve lista vazia quando não houve compras', async () => {
    await resetDatabase();

    const response = await request(app).get('/purchases');

    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });
});
