// Все настройки сервера читаются из переменных окружения (.env)
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(ROOT, '.env'), quiet: true });

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Не задана переменная ${name}. Выполните: npm run setup`);
  return value;
}

export const config = {
  port: Number(process.env.PORT) || 3000,
  jwtSecret: required('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  adminEmail: required('ADMIN_EMAIL').trim().toLowerCase(),
  adminPassword: required('ADMIN_PASSWORD'),
  dbPath: path.resolve(ROOT, process.env.DB_PATH || './data/studio.db'),
  trustProxy: Number(process.env.TRUST_PROXY) || 0,
  uploadsDir: path.join(ROOT, 'server', 'uploads'),
  seedImagesDir: path.join(ROOT, 'server', 'seed-images'),
  distDir: path.join(ROOT, 'dist'),
};
