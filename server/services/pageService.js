// SEO: подставляет title и description в index.html ещё на сервере
import { db } from '../db/database.js';

const PAGES = {
  '/': ['Arté Studio — дизайн-студия', 'Брендинг, сайты, интерфейсы, полиграфия и моушн. Дизайн-студия Arté Studio.'],
  '/works': ['Работы — Arté Studio', 'Портфолио студии: брендинг, веб-дизайн, UI/UX, полиграфия и моушн.'],
  '/services': ['Услуги и цены — Arté Studio', 'Услуги дизайн-студии: что входит, сроки и стоимость.'],
  '/about': ['О студии — Arté Studio', 'История, подход и команда дизайн-студии Arté Studio.'],
  '/contacts': ['Контакты и заявка — Arté Studio', 'Расскажите о проекте: ответим в течение дня.'],
};
const escape = (s) =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function renderPage(template, pathname) {
  const clean = pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname;
  let meta = PAGES[clean];
  let status = 200;

  const slug = clean.match(/^\/works\/([^/]+)$/)?.[1];
  if (slug) {
    const row = db.prepare('SELECT title, shortDescription FROM projects WHERE slug = ?').get(slug);
    if (row) meta = [`${row.title} — Arté Studio`, row.shortDescription];
  }
  if (clean === '/admin' || clean.startsWith('/admin/')) {
    meta = ['Панель управления — Arté Studio', 'Служебный раздел сайта.'];
  }
  if (!meta) {
    meta = ['Страница не найдена — Arté Studio', 'Такой страницы нет.'];
    status = 404;
  }

  const [title, description] = meta.map(escape);
  const html = template
    .replace(/<title>.*?<\/title>/, () => `<title>${title}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(")/, (m, a, b) => a + description + b);
  return { status, html };
}
