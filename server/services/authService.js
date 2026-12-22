// Вход администратора: bcrypt для паролей, JWT для сессии
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from '../db/database.js';
import { config } from '../config.js';
import { HttpError } from '../httpError.js';

/** Первый администратор создаётся из .env, если его ещё нет в базе */
export function ensureAdmin() {
  if (db.prepare('SELECT 1 FROM admins LIMIT 1').get()) return;
  db.prepare('INSERT INTO admins (email, passwordHash) VALUES (?, ?)')
    .run(config.adminEmail, bcrypt.hashSync(config.adminPassword, 10));
  console.log(`Создан администратор ${config.adminEmail}`);
}

export async function login(email, password) {
  const admin = db
    .prepare('SELECT * FROM admins WHERE email = ?')
    .get(String(email || '').trim().toLowerCase());
  const ok = admin && (await bcrypt.compare(String(password || ''), admin.passwordHash));
  // одно и то же сообщение, чтобы не подсказывать, существует ли такой email
  if (!ok) throw new HttpError(401, 'Неверный email или пароль');
  const token = jwt.sign({ sub: String(admin.id), email: admin.email }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
  return { token, email: admin.email };
}
