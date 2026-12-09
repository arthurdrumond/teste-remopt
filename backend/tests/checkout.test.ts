import { afterAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { sequelize, Product, Purchase, PurchaseItem } from '../src/models/index.js';
import { resetDatabase } from './helpers.js';

afterAll(async () => {
  await sequelize.close();
});

describe('POST /checkout', () => {
  it('registra a compra e baixa o estoque', async () => {
    const [arroz, feijao] = await resetDatabase([
      { name: 'Arroz 5kg', priceCents: 2990, stock: 10 },
      { name: 'Feijão 1kg', priceCents: 890, stock: 4 },
    ]);

    const response = await request(app)
      .post('/checkout')
      .send({
        items: [
          { productId: arroz!.id, quantity: 3 },
          { productId: feijao!.id, quantity: 2 },
        ],
      });

    expect(response.status).toBe(201);
    expect(response.body.totalCents).toBe(2990 * 3 + 890 * 2);
    expect(response.body.items).toHaveLength(2);

    await arroz!.reload();
    await feijao!.reload();
    expect(arroz!.stock).toBe(7);
    expect(feijao!.stock).toBe(2);

    expect(await Purchase.count()).toBe(1);
    expect(await PurchaseItem.count()).toBe(2);

    const purchase = await Purchase.findByPk(response.body.id);
    expect(purchase!.totalCents).toBe(2990 * 3 + 890 * 2);
  });

  it('soma valores em centavos sem erro de arredondamento', async () => {
    const [dez, vinte] = await resetDatabase([
      { name: 'Item de dez centavos', priceCents: 10, stock: 5 },
      { name: 'Item de vinte centavos', priceCents: 20, stock: 5 },
    ]);

    const response = await request(app)
      .post('/checkout')
      .send({
        items: [
          { productId: dez!.id, quantity: 1 },
          { productId: vinte!.id, quantity: 1 },
        ],
      });

    expect(response.status).toBe(201);
    expect(response.body.totalCents).toBe(30);
  });

  it('recusa a compra sem estoque suficiente e não altera nada no banco', async () => {
    const [arroz, cafe] = await resetDatabase([
      { name: 'Arroz 5kg', priceCents: 2990, stock: 5 },
      { name: 'Café 500g', priceCents: 1850, stock: 1 },
    ]);

    const response = await request(app)
      .post('/checkout')
      .send({
        items: [
          { productId: arroz!.id, quantity: 1 },
          { productId: cafe!.id, quantity: 2 },
        ],
      });

    expect(response.status).toBe(409);
    expect(response.body.error).toContain('Café 500g');
    expect(response.body.productId).toBe(cafe!.id);

    await arroz!.reload();
    await cafe!.reload();
    expect(arroz!.stock).toBe(5);
    expect(cafe!.stock).toBe(1);

    expect(await Purchase.count()).toBe(0);
    expect(await PurchaseItem.count()).toBe(0);
  });

  it('recusa produto esgotado', async () => {
    const [cafe] = await resetDatabase([{ name: 'Café 500g', priceCents: 1850, stock: 0 }]);

    const response = await request(app)
      .post('/checkout')
      .send({ items: [{ productId: cafe!.id, quantity: 1 }] });

    expect(response.status).toBe(409);
    expect(await Purchase.count()).toBe(0);
  });

  it('recusa carrinho vazio', async () => {
    const response = await request(app).post('/checkout').send({ items: [] });

    expect(response.status).toBe(400);
    expect(response.body.error).toContain('carrinho não pode estar vazio');
  });

  it('recusa quantidade zero ou negativa', async () => {
    const [arroz] = await resetDatabase([{ name: 'Arroz 5kg', priceCents: 2990, stock: 10 }]);

    const zero = await request(app)
      .post('/checkout')
      .send({ items: [{ productId: arroz!.id, quantity: 0 }] });

    const negativa = await request(app)
      .post('/checkout')
      .send({ items: [{ productId: arroz!.id, quantity: -2 }] });

    expect(zero.status).toBe(400);
    expect(zero.body.error).toContain('A quantidade deve ser maior que zero');
    expect(negativa.status).toBe(400);
    expect(negativa.body.error).toContain('A quantidade deve ser maior que zero');

    await arroz!.reload();
    expect(arroz!.stock).toBe(10);
    expect(await Purchase.count()).toBe(0);
  });

  it('recusa JSON inválido com 400', async () => {
    const response = await request(app)
      .post('/checkout')
      .set('Content-Type', 'application/json')
      .send('{"items": [');

    expect(response.status).toBe(400);
    expect(response.body.error).toBeDefined();
  });

  it('recusa corpo da requisição mal formado', async () => {
    const response = await request(app).post('/checkout').send({ itens: 'arroz' });

    expect(response.status).toBe(400);
    expect(response.body.error).toContain('lista de itens');
  });

  it('recusa produto que não existe', async () => {
    await resetDatabase();

    const response = await request(app)
      .post('/checkout')
      .send({ items: [{ productId: 9999, quantity: 1 }] });

    expect(response.status).toBe(400);
    expect(response.body.error).toContain('9999');
    expect(await Purchase.count()).toBe(0);
  });

  it('soma quantidades do mesmo produto em um único item', async () => {
    const [arroz] = await resetDatabase([{ name: 'Arroz 5kg', priceCents: 2990, stock: 10 }]);

    const response = await request(app)
      .post('/checkout')
      .send({
        items: [
          { productId: arroz!.id, quantity: 2 },
          { productId: arroz!.id, quantity: 3 },
        ],
      });

    expect(response.status).toBe(201);
    expect(response.body.items).toHaveLength(1);
    expect(response.body.items[0].quantity).toBe(5);
    expect(response.body.totalCents).toBe(2990 * 5);

    await arroz!.reload();
    expect(arroz!.stock).toBe(5);
    expect(await PurchaseItem.count()).toBe(1);
  });

  it('não vende o mesmo item duas vezes quando as compras chegam juntas', async () => {
    const [manteiga] = await resetDatabase([
      { name: 'Manteiga 200g', priceCents: 1290, stock: 1 },
    ]);

    const body = { items: [{ productId: manteiga!.id, quantity: 1 }] };

    const responses = await Promise.all([
      request(app).post('/checkout').send(body),
      request(app).post('/checkout').send(body),
    ]);

    const status = responses.map((response) => response.status).sort();
    expect(status).toEqual([201, 409]);

    await manteiga!.reload();
    expect(manteiga!.stock).toBe(0);
    expect(await Purchase.count()).toBe(1);
  });

  it('impede estoque negativo no banco', async () => {
    const [arroz] = await resetDatabase([{ name: 'Arroz 5kg', priceCents: 2990, stock: 1 }]);

    await expect(
      Product.decrement('stock', { by: 5, where: { id: arroz!.id } })
    ).rejects.toThrow();

    await arroz!.reload();
    expect(arroz!.stock).toBe(1);
  });
});
