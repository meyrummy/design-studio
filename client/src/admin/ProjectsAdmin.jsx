import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useCategoryName } from '../hooks/useCategories.js';
import { Confirm, useNotify } from './ui.jsx';

/** Забирает все работы постранично (API отдаёт не больше 100 за раз) */
export async function fetchAllProjects() {
  const items = [];
  for (let page = 1; ; page += 1) {
    const data = await api(`/projects?limit=100&page=${page}`);
    items.push(...data.items);
    if (page >= data.pages) return items;
  }
}

export default function ProjectsAdmin() {
  const [items, setItems] = useState(null);
  const [query, setQuery] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const notify = useNotify();
  const categoryName = useCategoryName();

  const load = useCallback(() => {
    fetchAllProjects().then(setItems).catch((e) => { setItems([]); notify(e.message, 'error'); });
  }, [notify]);
  useEffect(load, [load]);

  const needle = query.trim().toLowerCase();
  const visible = items?.filter((p) => `${p.title} ${p.client} ${p.tags.join(' ')}`.toLowerCase().includes(needle));

  const remove = async () => {
    try {
      await api(`/projects/${toDelete.id}`, { method: 'DELETE', admin: true });
      notify('Работа удалена');
      load();
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  return (
    <>
      <div className="admin__head">
        <h1>Работы</h1>
        <Link to="/admin/new" className="btn btn--small">+ Добавить работу</Link>
      </div>
      <label className="admin__filter">
        <span className="visually-hidden">Поиск по работам</span>
        <input type="search" placeholder="Поиск по названию, клиенту, тегам" value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>
      {!items && <p>Загрузка…</p>}
      {visible?.length === 0 && <p>Ничего не найдено.</p>}
      {visible?.length > 0 && (
        <table className="table">
          <thead>
            <tr><th>Обложка</th><th>Название</th><th>Категория</th><th>Год</th><th>На главной</th><th>Действия</th></tr>
          </thead>
          <tbody>
            {visible.map((p) => (
              <tr key={p.id}>
                <td data-label="Обложка"><img src={p.cover} alt="" loading="lazy" width="96" height="72" /></td>
                <td data-label="Название"><b>{p.title}</b></td>
                <td data-label="Категория">{categoryName(p.category)}</td>
                <td data-label="Год">{p.year}</td>
                <td data-label="На главной">{p.isFeatured ? '★ Да' : 'Нет'}</td>
                <td data-label="Действия">
                  <div className="row-actions">
                    <Link to={`/admin/edit/${p.id}`} aria-label={`Изменить «${p.title}»`}>Изменить</Link>
                    <button type="button" onClick={() => setToDelete(p)} aria-label={`Удалить «${p.title}»`}>Удалить</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {toDelete && <Confirm title="Удалить работу?" text={`«${toDelete.title}» исчезнет с сайта. Это действие нельзя отменить.`} onConfirm={remove} onClose={() => setToDelete(null)} />}
    </>
  );
}
