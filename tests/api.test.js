// Тесты REST API: npm test (используется временная база данных)
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';

const dir = mkdtempSync(path.join(tmpdir(), 'studio-'));
Object.assign(process.env, {
  DB_PATH: path.join(dir, 'test.db'),
  JWT_SECRET: 'test-secret',
  ADMIN_EMAIL: 'admin@example.com',
  ADMIN_PASSWORD: 'test-password',
});

let server;
let base;
let token;
const uploaded = [];

before(async () => {
  const { createApp } = await import('../server/app.js');
  server = createApp().listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://localhost:${server.address().port}`;
});

after(() => {
  server.close();
  for (const file of uploaded) rmSync(new URL(`../server${file}`, import.meta.url), { force: true });
  rmSync(dir, { recursive: true, force: true });
});

async function call(method, url, body, auth) {
  const headers = {};
  if (auth) headers.Authorization = `Bearer ${auth}`;
  const isForm = body instanceof FormData;
  if (body && !isForm) headers['Content-Type'] = 'application/json';
  const res = await fetch(base + url, { method, headers, body: body && !isForm ? JSON.stringify(body) : body });
  return { status: res.status, body: await res.json() };
}

test('список работ: пагинация, фильтры, поиск', async () => {
  const all = await call('GET', '/api/projects?limit=6&page=2');
  assert.equal(all.body.total, 20);
  assert.equal(all.body.items.length, 6);
  const featured = await call('GET', '/api/projects?featured=true');
  assert.ok(featured.body.total >= 3 && featured.body.total <= 6);
  const web = await call('GET', '/api/projects?category=web');
  assert.ok(web.body.items.every((p) => p.category === 'web'));
  const byTag = await call('GET', `/api/projects?q=${encodeURIComponent('УПАКОВКА')}`);
  assert.ok(byTag.body.total >= 2, 'поиск по тегу без учёта регистра');
  const percent = await call('GET', '/api/projects?q=%25');
  assert.equal(percent.body.total, 0);
});

test('работа по slug и категории', async () => {
  const one = await call('GET', '/api/projects/coffee-brand');
  assert.equal(one.body.images.length, 3);
  assert.equal(one.body.related.length, 3);
  assert.ok(one.body.prev.slug && one.body.next.slug);
  const missing = await call('GET', '/api/projects/nope');
  assert.equal(missing.status, 404);
  assert.ok(missing.body.error);
  const categories = await call('GET', '/api/categories');
  assert.equal(categories.body.length, 5);
  assert.equal(categories.body.reduce((s, c) => s + c.count, 0), 20);
});

test('закрытые эндпоинты без токена отвечают 401', async () => {
  for (const [method, url] of [
    ['POST', '/api/projects'], ['PUT', '/api/projects/1'], ['DELETE', '/api/projects/1'],
    ['POST', '/api/upload'], ['GET', '/api/requests'], ['PATCH', '/api/requests/1'], ['DELETE', '/api/requests/1'],
  ]) {
    assert.equal((await call(method, url)).status, 401, `${method} ${url}`);
    assert.equal((await call(method, url, undefined, 'bad.token')).status, 401);
  }
});

test('вход администратора', async () => {
  const wrong = await call('POST', '/api/auth/login', { email: 'admin@example.com', password: 'x' });
  assert.equal(wrong.status, 401);
  const ok = await call('POST', '/api/auth/login', { email: 'admin@example.com', password: 'test-password' });
  assert.equal(ok.status, 200);
  token = ok.body.token;
});

test('добавление, изменение и удаление работы', async () => {
  const empty = await call('POST', '/api/projects', {}, token);
  assert.equal(empty.status, 400);
  assert.deepEqual(Object.keys(empty.body.fields).sort(), ['category', 'cover', 'slug', 'title']);

  const data = { title: 'Тест', slug: 'test-work', category: 'web', cover: '/images/seed/coffee-brand-0.webp', tags: ['проба'] };
  const created = await call('POST', '/api/projects', data, token);
  assert.equal(created.status, 201);
  assert.equal((await call('POST', '/api/projects', data, token)).status, 409);
  const updated = await call('PUT', `/api/projects/${created.body.id}`, { ...data, title: 'Новое имя' }, token);
  assert.equal(updated.body.title, 'Новое имя');
  assert.equal((await call('DELETE', `/api/projects/${created.body.id}`, undefined, token)).status, 200);
  assert.equal((await call('GET', '/api/projects/test-work')).status, 404);
});

test('загрузка изображений', async () => {
  const send = (buffer, type, name) => {
    const form = new FormData();
    form.append('image', new Blob([buffer], { type }), name);
    return call('POST', '/api/upload', form, token);
  };
  const png = await sharp({ create: { width: 40, height: 30, channels: 3, background: '#f50' } }).png().toBuffer();
  const ok = await send(png, 'image/png', 'a.png');
  assert.equal(ok.status, 201);
  assert.match(ok.body.path, /^\/uploads\/.+\.webp$/);
  uploaded.push(ok.body.path);
  assert.equal((await send('text', 'text/plain', 'a.txt')).status, 400);
  assert.equal((await send('не картинка', 'image/png', 'fake.png')).status, 400);
  assert.equal((await send(Buffer.alloc(5 * 1024 * 1024 + 1), 'image/png', 'big.png')).status, 400);
});

test('заявки: проверка, статусы, лимит 5 в минуту', async () => {
  const good = { name: 'Анна', email: 'anna@example.com', message: 'Нужен логотип для кафе' };
  const bad = await call('POST', '/api/requests', { email: 'нет', message: 'мало' });
  assert.equal(bad.status, 400);
  assert.deepEqual(Object.keys(bad.body.fields).sort(), ['email', 'message', 'name']);
  const created = await call('POST', '/api/requests', good);
  assert.equal(created.status, 201);
  assert.equal(created.body.status, 'new');

  const { id } = created.body;
  assert.equal((await call('GET', '/api/requests?status=new', undefined, token)).body.items.length, 1);
  assert.equal((await call('PATCH', `/api/requests/${id}`, { status: 'x' }, token)).status, 400);
  assert.equal((await call('PATCH', `/api/requests/${id}`, { status: 'done' }, token)).body.status, 'done');
  assert.equal((await call('DELETE', `/api/requests/${id}`, undefined, token)).status, 200);

  for (let i = 0; i < 3; i += 1) await call('POST', '/api/requests', good);
  const sixth = await call('POST', '/api/requests', good);
  assert.equal(sixth.status, 429);
  assert.ok(sixth.body.error);
});

test('ошибки и неизвестные адреса', async () => {
  assert.equal((await call('GET', '/api/unknown')).status, 404);
  const res = await fetch(`${base}/api/requests`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' });
  assert.ok([400, 429].includes(res.status));
});
