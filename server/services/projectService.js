// Работа с портфолио: проверка данных и запросы к БД
import { db } from '../db/database.js';
import { CATEGORIES } from '../categories.js';
import { HttpError, validationError } from '../httpError.js';

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const COLUMNS = [
  'title', 'slug', 'category', 'client', 'year', 'shortDescription',
  'description', 'cover', 'images', 'tags', 'isFeatured', 'searchText',
];

/** Строка таблицы -> объект для API */
function toProject(row) {
  if (!row) return null;
  const { searchText, ...rest } = row;
  return {
    ...rest,
    images: JSON.parse(row.images),
    tags: JSON.parse(row.tags),
    isFeatured: Boolean(row.isFeatured),
  };
}

const text = (value) => (typeof value === 'string' ? value.trim() : '');
const list = (value) =>
  Array.isArray(value) ? value.map(text).filter(Boolean) : [];
const isImagePath = (value) => /^(\/(?!\/)|https:\/\/)/.test(value);

function validate(body = {}) {
  const data = {
    title: text(body.title),
    slug: text(body.slug),
    category: text(body.category),
    client: text(body.client),
    year: Number(body.year || new Date().getFullYear()),
    shortDescription: text(body.shortDescription),
    description: text(body.description),
    cover: text(body.cover),
    images: list(body.images),
    tags: list(body.tags),
    isFeatured: body.isFeatured === true || body.isFeatured === 'true' ? 1 : 0,
  };
  const errors = {};

  if (!data.title) errors.title = 'Укажите название';
  else if (data.title.length > 120) errors.title = 'Название — не длиннее 120 символов';
  if (!data.slug) errors.slug = 'Укажите slug';
  else if (!SLUG_RE.test(data.slug)) errors.slug = 'Slug: только латиница в нижнем регистре, цифры и дефис';
  if (!CATEGORIES.some((c) => c.slug === data.category)) errors.category = 'Выберите категорию';
  if (!data.cover) errors.cover = 'Загрузите обложку';
  else if (!isImagePath(data.cover)) errors.cover = 'Неверный путь к обложке';
  if (!data.images.every(isImagePath)) errors.images = 'Неверный путь к изображению галереи';
  if (!Number.isInteger(data.year) || data.year < 1990 || data.year > 2100) errors.year = 'Год — число от 1990 до 2100';
  if (data.shortDescription.length > 150) errors.shortDescription = 'Краткое описание — до 150 символов';

  if (Object.keys(errors).length) throw validationError(errors);

  data.searchText = [data.title, ...data.tags].join(' ').toLocaleLowerCase('ru');
  data.images = JSON.stringify(data.images);
  data.tags = JSON.stringify(data.tags);
  return data;
}

function assertSlugFree(slug, exceptId = 0) {
  if (db.prepare('SELECT 1 FROM projects WHERE slug = ? AND id != ?').get(slug, exceptId)) {
    throw new HttpError(409, 'Работа с таким slug уже есть', { slug: 'Этот slug уже занят' });
  }
}

export function listProjects({ category, featured, q, page = 1, limit = 9 }) {
  const where = [];
  const params = [];
  if (category) {
    where.push('category = ?');
    params.push(String(category));
  }
  if (String(featured) === 'true') where.push('isFeatured = 1');
  if (q) {
    // экранируем спецсимволы LIKE, чтобы поиск «100%» работал буквально
    const needle = String(q).trim().toLocaleLowerCase('ru').replace(/[\\%_]/g, '\\$&');
    where.push("searchText LIKE ? ESCAPE '\\'");
    params.push(`%${needle}%`);
  }
  const sql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const size = Math.min(Math.max(parseInt(limit, 10) || 9, 1), 100);
  const current = Math.max(parseInt(page, 10) || 1, 1);

  const { total } = db.prepare(`SELECT COUNT(*) AS total FROM projects ${sql}`).get(...params);
  const items = db
    .prepare(`SELECT * FROM projects ${sql} ORDER BY year DESC, createdAt DESC, id DESC LIMIT ? OFFSET ?`)
    .all(...params, size, (current - 1) * size)
    .map(toProject);

  return { items, total, page: current, limit: size, pages: Math.ceil(total / size) };
}

/** Работа по slug + «другие работы» и соседи для навигации */
export function getBySlug(slug) {
  const project = toProject(db.prepare('SELECT * FROM projects WHERE slug = ?').get(slug));
  if (!project) throw new HttpError(404, 'Работа не найдена');

  const all = db
    .prepare('SELECT * FROM projects ORDER BY year DESC, createdAt DESC, id DESC')
    .all()
    .map(toProject);
  const index = all.findIndex((p) => p.id === project.id);
  const brief = ({ title, slug: s, category, cover, shortDescription }) =>
    ({ title, slug: s, category, cover, shortDescription });

  return {
    ...project,
    related: all.filter((p) => p.category === project.category && p.id !== project.id).slice(0, 3).map(brief),
    prev: brief(all[(index - 1 + all.length) % all.length]),
    next: brief(all[(index + 1) % all.length]),
  };
}

const getById = (id) => toProject(db.prepare('SELECT * FROM projects WHERE id = ?').get(id));

export function createProject(body) {
  const data = validate(body);
  assertSlugFree(data.slug);
  const marks = COLUMNS.map(() => '?').join(', ');
  const result = db
    .prepare(`INSERT INTO projects (${COLUMNS.join(', ')}, createdAt) VALUES (${marks}, ?)`)
    .run(...COLUMNS.map((c) => data[c]), body.createdAt || new Date().toISOString());
  return getById(result.lastInsertRowid);
}

export function updateProject(id, body) {
  if (!getById(id)) throw new HttpError(404, 'Работа не найдена');
  const data = validate(body);
  assertSlugFree(data.slug, Number(id));
  db.prepare(`UPDATE projects SET ${COLUMNS.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`)
    .run(...COLUMNS.map((c) => data[c]), id);
  return getById(id);
}

export function deleteProject(id) {
  const result = db.prepare('DELETE FROM projects WHERE id = ?').run(id);
  if (!result.changes) throw new HttpError(404, 'Работа не найдена');
}

export function categoriesWithCounts() {
  const rows = db.prepare('SELECT category, COUNT(*) AS count FROM projects GROUP BY category').all();
  const counts = Object.fromEntries(rows.map((r) => [r.category, r.count]));
  return CATEGORIES.map((c) => ({ ...c, count: counts[c.slug] || 0 }));
}
