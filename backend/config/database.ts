import dotenv from 'dotenv';
import { Sequelize } from 'sequelize';

dotenv.config();

const connectionUrl = process.env.DATABASE_URL;

if (!connectionUrl) {
  throw new Error('Variável de ambiente DATABASE_URL não definida');
}

export const sequelize = new Sequelize(connectionUrl, {
  logging: false,
});

export async function connectDatabase(): Promise<void> {
  await sequelize.authenticate();
  console.log('Conectado ao Postgres');
}