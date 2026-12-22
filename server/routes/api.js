// Все маршруты REST API
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { requireAdmin } from '../middleware/auth.js';
import { receiveImage, saveImage } from '../middleware/upload.js';
import * as projects from '../controllers/projectController.js';
import * as requests from '../controllers/requestController.js';
import { login } from '../services/authService.js';

export function createApiRouter() {
  const api = Router();

  const limiter = (limit, message) =>
    rateLimit({
      windowMs: 60_000,
      limit,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: message },
    });

  // Публичные эндпоинты
  api.get('/projects', projects.list);
  api.get('/projects/:slug', projects.one);
  api.get('/categories', projects.categories);
  api.post('/requests', limiter(5, 'Слишком много заявок. Попробуйте через минуту'), requests.create);

  // Вход (ограничение защищает от подбора пароля)
  api.post('/auth/login', limiter(10, 'Слишком много попыток входа. Подождите минуту'), async (req, res) => {
    res.json(await login(req.body?.email, req.body?.password));
  });

  // Только для администратора
  api.post('/projects', requireAdmin, projects.create);
  api.put('/projects/:id', requireAdmin, projects.update);
  api.delete('/projects/:id', requireAdmin, projects.remove);
  api.post('/upload', requireAdmin, receiveImage, async (req, res) => {
    res.status(201).json({ path: await saveImage(req.file) });
  });
  api.get('/requests', requireAdmin, requests.list);
  api.patch('/requests/:id', requireAdmin, requests.update);
  api.delete('/requests/:id', requireAdmin, requests.remove);

  api.use((req, res) => res.status(404).json({ error: 'Эндпоинт не найден' }));
  return api;
}
