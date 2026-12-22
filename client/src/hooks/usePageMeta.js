// Заголовок и описание страницы для SEO
import { useEffect } from 'react';

export function usePageMeta(title, description) {
  useEffect(() => {
    if (!title) return;
    document.title = title === 'home' ? 'Arté Studio — дизайн-студия' : `${title} — Arté Studio`;
    if (description) {
      document.querySelector('meta[name="description"]')?.setAttribute('content', description);
    }
  }, [title, description]);
}
