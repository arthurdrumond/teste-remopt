import app from './app.js';
import { sequelize } from './config/database.js';
import { ensureConstraints } from './db/constraints.js';
import { seedIfEmpty } from './seed.js';

const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3333;

async function start() {
  await sequelize.authenticate();
  await sequelize.sync();
  await ensureConstraints();
  await seedIfEmpty();

  const server = app.listen(PORT, () => {
    console.log(`Backend rodando na porta ${PORT}`);
  });

  const shutdown = () => {
    server.close(async () => {
      await sequelize.close();
      process.exit(0);
    });
  };

  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
}

start().catch((err) => {
  console.error('Falha ao iniciar o servidor', err);
  process.exit(1);
});
