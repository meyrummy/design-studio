import { Link } from 'react-router-dom';
import { usePageMeta } from '../hooks/usePageMeta.js';

export default function NotFound() {
  usePageMeta('Страница не найдена', 'Такой страницы нет.');
  return (
    <section className="section container not-found">
      <p className="not-found__code" aria-hidden="true">404</p>
      <h1>Страница не найдена</h1>
      <p>Возможно, её переместили или удалили.</p>
      <Link to="/" className="btn">На главную</Link>
    </section>
  );
}
