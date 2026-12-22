// Заголовок и описание страницы для SEO
import { useEffect } from 'react';

export function usePageMeta(title, description) {
  useEffect(() => {
    if (!title) return;
    document.title = title === 'home' ? 'Лисий кернинг — дизайн-студия' : `${title} — Лисий кернинг`;
    if (description) {
      document.querySelector('meta[name="description"]')?.setAttribute('content', description);
    }
  }, [title, description]);
}
