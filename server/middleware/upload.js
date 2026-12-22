// Приём изображения: только jpg/png/webp до 5 МБ, сохраняем в сжатом webp
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import multer from 'multer';
import sharp from 'sharp';
import { config } from '../config.js';
import { HttpError } from '../httpError.js';

const TYPES = ['image/jpeg', 'image/png', 'image/webp'];
mkdirSync(config.uploadsDir, { recursive: true });

export const receiveImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, done) => {
    if (TYPES.includes(file.mimetype)) done(null, true);
    else done(new HttpError(400, 'Разрешены только изображения jpg, png или webp'));
  },
}).single('image');

export async function saveImage(file) {
  if (!file) throw new HttpError(400, 'Файл не получен (поле image)');
  const name = `${randomUUID()}.webp`;
  try {
    const image = sharp(file.buffer, { limitInputPixels: 40_000_000 });
    // проверяем настоящее содержимое файла, а не только заявленный тип
    const { format } = await image.metadata();
    if (!['jpeg', 'png', 'webp'].includes(format)) throw new Error('format');
    await image
      .rotate()
      .resize({ width: 1920, height: 1920, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toFile(path.join(config.uploadsDir, name));
  } catch {
    throw new HttpError(400, 'Файл повреждён или не является изображением');
  }
  return `/uploads/${name}`;
}
