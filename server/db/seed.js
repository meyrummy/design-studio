// Начальные данные: добавляются только в пустую таблицу работ
import { readFileSync } from 'node:fs';
import { db } from './database.js';
import { createProject } from '../services/projectService.js';

export function seedProjects() {
  if (db.prepare('SELECT 1 FROM projects LIMIT 1').get()) return;
  const items = JSON.parse(readFileSync(new URL('./seed-data.json', import.meta.url), 'utf8'));
  const start = Date.UTC(2026, 0, 10);

  items.forEach((item, i) => {
    const image = (n) => `/images/seed/${item.slug}-${n}.webp`;
    createProject({
      ...item,
      description: `Задача\n${item.task}\n\nРешение\n${item.solution}\n\nРезультат\n${item.result}`,
      cover: image(0),
      images: [image(1), image(2), image(3)],
      createdAt: new Date(start + (items.length - i) * 86_400_000 * 7).toISOString(),
    });
  });
  console.log(`Добавлены начальные работы: ${items.length}`);
}
