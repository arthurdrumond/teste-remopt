import express from 'express'
import { Router } from 'express';
import type { Request, Response } from 'express';
import { connectDatabase } from './config/database.js';

const app = express();

const route = Router()

app.use(express.json())

route.get('/', (req: Request, res: Response) => {
  res.json({ message: 'hello world with Typescript' })
})

app.use(route)

async function start() {
  await connectDatabase();

  app.listen(3333, () => console.log('server running on port 3333'));
}

start().catch((err) => {
  console.error('Falha ao iniciar o servidor:', err);
  process.exit(1);
});