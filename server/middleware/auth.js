// Пропускает запрос только с действующим токеном в заголовке Authorization
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { HttpError } from '../httpError.js';

export function requireAdmin(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) throw new HttpError(401, 'Требуется авторизация');
  try {
    req.admin = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    throw new HttpError(401, 'Сессия истекла или токен неверен');
  }
  next();
}
