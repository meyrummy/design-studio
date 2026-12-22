// Сборка Express-приложения: API, статика и страницы сайта
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import express from 'express';
import { config } from './config.js';
import { createApiRouter } from './routes/api.js';
import { ensureAdmin } from './services/authService.js';
import { seedProjects } from './db/seed.js';
import { renderPage } from './services/pageService.js';

export function createApp() {
  ensureAdmin();
  seedProjects();

  const app = express();
  app.disable('x-powered-by');
  if (config.trustProxy) app.set('trust proxy', config.trustProxy);
  app.use((req, res, next) => {
    res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY' });
    next();
  });
  app.use(express.json({ limit: '100kb' }));
  app.use('/api', createApiRouter());

  const cache = { maxAge: '7d' };
  app.use('/uploads', express.static(config.uploadsDir, cache));
  app.use('/images/seed', express.static(config.seedImagesDir, cache));
  app.use(express.static(config.distDir, { index: false }));
  // отсутствующие файлы — честный 404, а не страница сайта
  app.use(['/uploads', '/images', '/assets', '/img'], (req, res) => res.status(404).json({ error: 'Файл не найден' }));

  const indexPath = path.join(config.distDir, 'index.html');
  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    if (!existsSync(indexPath)) return res.status(500).json({ error: 'Клиент не собран: npm run build' });
    const { status, html } = renderPage(readFileSync(indexPath, 'utf8'), req.path);
    res.status(status).type('html').send(html);
  });
  app.use((req, res) => res.status(404).json({ error: 'Не найдено' }));

  // Единый обработчик ошибок: всегда JSON с полем error
  app.use((err, req, res, next) => {
    let status = err.status || 500;
    let message = err.message;
    if (err.code === 'LIMIT_FILE_SIZE') [status, message] = [400, 'Файл больше 5 МБ'];
    else if (err.name === 'MulterError') [status, message] = [400, 'Ошибка загрузки файла'];
    else if (err.type === 'entity.parse.failed') message = 'Некорректный JSON';
    if (status >= 500) {
      console.error(err);
      message = 'Внутренняя ошибка сервера';
    }
    res.status(status).json({ error: message, ...(err.fields && { fields: err.fields }) });
  });

  return app;
}
