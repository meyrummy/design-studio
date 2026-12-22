// Заявки клиентов
import { db } from '../db/database.js';
import { HttpError, validationError } from '../httpError.js';

export const STATUSES = ['new', 'in_progress', 'done'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const text = (value) => (typeof value === 'string' ? value.trim() : '');
const find = (id) => db.prepare('SELECT * FROM requests WHERE id = ?').get(id);

export function createRequest(body = {}) {
  const data = {
    name: text(body.name),
    email: text(body.email),
    phone: text(body.phone),
    service: text(body.service),
    budget: text(body.budget),
    message: text(body.message),
  };
  const errors = {};
  if (!data.name) errors.name = 'Укажите имя';
  else if (data.name.length > 100) errors.name = 'Имя — не длиннее 100 символов';
  if (!data.email) errors.email = 'Укажите email';
  else if (!EMAIL_RE.test(data.email) || data.email.length > 150) errors.email = 'Неверный формат email';
  if (data.phone && !/^[+\d][\d\s()-]{5,24}$/.test(data.phone)) errors.phone = 'Неверный формат телефона';
  if (data.service.length > 100) errors.service = 'Слишком длинное название услуги';
  if (data.budget.length > 100) errors.budget = 'Слишком длинное значение бюджета';
  if (data.message.length < 10) errors.message = 'Опишите задачу — не менее 10 символов';
  else if (data.message.length > 3000) errors.message = 'Описание — не длиннее 3000 символов';
  if (Object.keys(errors).length) throw validationError(errors);

  const result = db
    .prepare(`INSERT INTO requests (name, email, phone, service, budget, message, createdAt)
              VALUES (?, ?, ?, ?, ?, ?, ?)`)
    .run(data.name, data.email, data.phone, data.service, data.budget, data.message, new Date().toISOString());
  return find(result.lastInsertRowid);
}

export function listRequests(status) {
  if (status && !STATUSES.includes(status)) throw validationError({ status: 'Неизвестный статус' });
  const items = status
    ? db.prepare('SELECT * FROM requests WHERE status = ? ORDER BY id DESC').all(status)
    : db.prepare('SELECT * FROM requests ORDER BY id DESC').all();
  const { newCount } = db.prepare("SELECT COUNT(*) AS newCount FROM requests WHERE status = 'new'").get();
  return { items, newCount };
}

export function setStatus(id, status) {
  if (!STATUSES.includes(status)) throw validationError({ status: 'Статус: new, in_progress или done' });
  const result = db.prepare('UPDATE requests SET status = ? WHERE id = ?').run(status, id);
  if (!result.changes) throw new HttpError(404, 'Заявка не найдена');
  return find(id);
}

export function deleteRequest(id) {
  const result = db.prepare('DELETE FROM requests WHERE id = ?').run(id);
  if (!result.changes) throw new HttpError(404, 'Заявка не найдена');
}
