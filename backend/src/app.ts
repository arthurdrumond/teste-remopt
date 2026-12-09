import express, { type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import productsRouter from './routes/products.js';
import checkoutRouter from './routes/checkout.js';
import purchasesRouter from './routes/purchases.js';

const app = express();

app.use(cors());
app.use(express.json());

app.use('/products', productsRouter);
app.use('/checkout', checkoutRouter);
app.use('/purchases', purchasesRouter);

app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'Rota não encontrada' });
});

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  res.status(500).json({ error: 'Erro interno do servidor' });
});

export default app;