import express, { type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import productsRouter from './routes/products.js';
import checkoutRouter from './routes/checkout.js';
import purchasesRouter from './routes/purchases.js';
import { AppError } from './errors.js';

const app = express();

app.use(cors());
app.use(express.json());

app.use('/products', productsRouter);
app.use('/checkout', checkoutRouter);
app.use('/purchases', purchasesRouter);

app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'Rota não encontrada' });
});

function clientErrorStatus(err: unknown): number | null {
  if (typeof err !== 'object' || err === null || !('status' in err)) {
    return null;
  }

  const { status } = err;
  return typeof status === 'number' && status >= 400 && status < 500 ? status : null;
}

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message, ...(err.payload ?? {}) });
    return;
  }

  const status = clientErrorStatus(err);
  if (status !== null) {
    res.status(status).json({ error: 'Requisição inválida: verifique o corpo enviado' });
    return;
  }

  console.error(err);
  res.status(500).json({ error: 'Erro interno do servidor' });
});

export default app;
