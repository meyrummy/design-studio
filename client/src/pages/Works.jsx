// Портфолио: фильтр по категориям, поиск и «Показать ещё»
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { useApi } from '../hooks/useApi.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import ProjectCard from '../components/ProjectCard.jsx';
import { ErrorState, Skeletons } from '../components/States.jsx';

const PAGE_SIZE = 6;
const EMPTY = { key: null, items: [], page: 0, total: 0, error: null };

export default function Works() {
  usePageMeta('Работы', 'Портфолио студии: брендинг, веб-дизайн, UI/UX, полиграфия и моушн.');
  const [params, setParams] = useSearchParams();
  const category = params.get('category') ?? '';
  const q = params.get('q') ?? '';
  const [search, setSearch] = useState(q);
  const [list, setList] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const categories = useApi('/categories');

  const timer = useRef(null);

  // берём актуальный адрес из window, чтобы отложенный вызов не вернул старые фильтры
  const setParam = (name, value, options) => {
    const next = new URLSearchParams(window.location.search);
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next, options);
  };

  // поле поиска обновляет адрес с небольшой задержкой
  const onSearch = (value) => {
    setSearch(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setParam('q', value.trim(), { replace: true }), 350);
  };
  const reset = () => {
    clearTimeout(timer.current);
    setSearch('');
    setParams({});
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  // кнопки «назад/вперёд» возвращают значение в поле
  useEffect(() => { if (search.trim() !== q) setSearch(q); }, [q]);

  const key = new URLSearchParams({ category, q }).toString();
  const url = (page) => `/projects?${key}&page=${page}&limit=${PAGE_SIZE}`;

  useEffect(() => {
    const controller = new AbortController();
    setList(EMPTY);
    setBusy(true);
    api(url(1), { signal: controller.signal })
      .then((d) => { setList({ key, items: d.items, page: 1, total: d.total, error: null }); setBusy(false); })
      .catch((error) => {
        if (error.name === 'AbortError') return;
        setList({ ...EMPTY, key, error });
        setBusy(false);
      });
    return () => controller.abort();
  }, [key, attempt]);

  const loadMore = async () => {
    setBusy(true);
    try {
      const d = await api(url(list.page + 1));
      // если пока грузили сменили фильтр, ответ отбрасываем
      setList((current) => current.key !== key ? current
        : { ...current, items: [...current.items, ...d.items], page: d.page, total: d.total, error: null });
    } catch (error) {
      setList((current) => ({ ...current, error }));
    } finally {
      setBusy(false);
    }
  };

  const ready = list.key === key;
  const total = categories.data?.reduce((sum, c) => sum + c.count, 0);
  const tabs = [{ slug: '', name: 'Все', count: total }, ...(categories.data ?? [])];

  return (
    <section className="section container">
      <h1>Работы</h1>
      <div className="toolbar">
        <div className="tabs" role="group" aria-label="Категории">
          {tabs.map((t) => (
            <button key={t.slug} type="button" className="tab" aria-pressed={category === t.slug}
              onClick={() => setParam('category', t.slug)}>
              {t.name} <sup>{t.count}</sup>
            </button>
          ))}
        </div>
        <label className="search">
          <span className="visually-hidden">Поиск по названию и тегам</span>
          <input type="search" placeholder="Поиск по названию и тегам" value={search} onChange={(e) => onSearch(e.target.value)} />
        </label>
      </div>

      {(!ready || (busy && !list.items.length)) && <Skeletons />}
      {ready && list.error && !list.items.length && <ErrorState message={list.error.message} onRetry={() => setAttempt((n) => n + 1)} />}
      {ready && !busy && !list.error && !list.items.length && (
        <div className="state">
          <h2>Ничего не найдено</h2>
          <p>Попробуйте другое слово или категорию.</p>
          <button type="button" className="btn" onClick={reset}>Сбросить фильтры</button>
        </div>
      )}
      {ready && list.items.length > 0 && (
        <>
          <p className="visually-hidden" aria-live="polite">Найдено работ: {list.total}</p>
          <div className="grid" key={key}>
            {list.items.map((p, i) => (
              <div key={p.id} className="appear" style={{ '--delay': `${(i % PAGE_SIZE) * 70}ms` }}>
                <ProjectCard project={p} eager={i < 3} heading="h2" />
              </div>
            ))}
          </div>
          {list.error && <p className="notice notice--error" role="alert">{list.error.message} Нажмите кнопку ещё раз.</p>}
          {list.items.length < list.total && (
            <div className="center">
              <button type="button" className="btn" onClick={loadMore} disabled={busy}>
                {busy ? 'Загружаем…' : `Показать ещё (${list.total - list.items.length})`}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
