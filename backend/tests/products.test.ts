import { afterAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { sequelize, Product } from '../src/models/index.js';
import type { Category } from '../src/categories.js';
import { resetDatabase } from './helpers.js';

afterAll(async () => {
  await sequelize.close();
});

describe('GET /products', () => {
  it('lista produtos e marca os esgotados como indisponíveis', async () => {
    await resetDatabase([
      { name: 'Arroz 5kg', priceCents: 2990, stock: 10 },
      { name: 'Café 500g', priceCents: 1850, stock: 0 },
    ]);

    const response = await request(app).get('/products');

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(2);
    expect(response.body[0]).toMatchObject({ name: 'Arroz 5kg', stock: 10, available: true });
    expect(response.body[1]).toMatchObject({ name: 'Café 500g', stock: 0, available: false });
  });

  it('devolve a categoria de cada produto', async () => {
    await resetDatabase([
      { name: 'Arroz 5kg', category: 'graos', priceCents: 2990, stock: 10 },
      { name: 'Refrigerante 2L', category: 'bebidas', priceCents: 899, stock: 4 },
    ]);

    const response = await request(app).get('/products');

    expect(response.body.map((product: { category: string }) => product.category)).toEqual([
      'graos',
      'bebidas',
    ]);
  });

  it('recusa categoria fora da lista', async () => {
    await resetDatabase();

    await expect(
      Product.create({
        name: 'Sabão',
        category: 'limpeza' as Category,
        priceCents: 500,
        stock: 1,
      })
    ).rejects.toThrow();
  });

  it('filtra por nome', async () => {
    await resetDatabase([
      { name: 'Arroz 5kg', priceCents: 2990, stock: 10 },
      { name: 'Café 500g', priceCents: 1850, stock: 3 },
    ]);

    const response = await request(app).get('/products').query({ search: 'caf' });

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(1);
    expect(response.body[0].name).toBe('Café 500g');
  });

  it('trata % e _ da busca como texto, não como curinga', async () => {
    await resetDatabase([
      { name: 'Arroz 5kg', priceCents: 2990, stock: 10 },
      { name: 'Sabão 100% natural', priceCents: 890, stock: 3 },
      { name: 'Sal_grosso', priceCents: 450, stock: 3 },
    ]);

    const porcento = await request(app).get('/products').query({ search: '%' });
    const sublinhado = await request(app).get('/products').query({ search: '_' });

    expect(porcento.body.map((product: { name: string }) => product.name)).toEqual([
      'Sabão 100% natural',
    ]);
    expect(sublinhado.body.map((product: { name: string }) => product.name)).toEqual([
      'Sal_grosso',
    ]);
  });

  it('pagina os resultados', async () => {
    await resetDatabase([
      { name: 'Arroz 5kg', priceCents: 2990, stock: 10 },
      { name: 'Café 500g', priceCents: 1850, stock: 3 },
      { name: 'Sal 1kg', priceCents: 250, stock: 7 },
    ]);

    const response = await request(app).get('/products').query({ page: 2, pageSize: 2 });

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(1);
    expect(response.body[0].name).toBe('Sal 1kg');
  });
});

describe('GET /products com parâmetros inválidos', () => {
  it('recusa pageSize acima do limite', async () => {
    const response = await request(app).get('/products').query({ pageSize: 1000 });

    expect(response.status).toBe(400);
    expect(response.body.error).toContain('no máximo 100');
  });

  it('recusa page que não é número', async () => {
    const response = await request(app).get('/products').query({ page: 'abc' });

    expect(response.status).toBe(400);
  });
});

describe('rotas desconhecidas', () => {
  it('responde 404', async () => {
    const response = await request(app).get('/nao-existe');

    expect(response.status).toBe(404);
    expect(response.body.error).toBe('Rota não encontrada');
  });
});
