// Создаёт .env из .env.example при первом запуске и генерирует секрет JWT.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

const env = new URL('../.env', import.meta.url);
const example = new URL('../.env.example', import.meta.url);

if (!existsSync(env)) {
  const text = readFileSync(example, 'utf8').replace(
    'JWT_SECRET=change-me',
    `JWT_SECRET=${randomBytes(32).toString('hex')}`,
  );
  writeFileSync(env, text);
  console.log('Создан файл .env (на основе .env.example)');
}
