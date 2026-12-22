import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import Modal from '../components/Modal.jsx';
import { Confirm, useNotify } from './ui.jsx';

const STATUSES = { new: 'Новая', in_progress: 'В работе', done: 'Завершена' };
const date = (iso) => new Date(iso).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' });

export default function RequestsAdmin({ onChange }) {
  const [filter, setFilter] = useState('');
  const [items, setItems] = useState(null);
  const [selected, setSelected] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const notify = useNotify();

  const load = useCallback(() => {
    api(`/requests${filter ? `?status=${filter}` : ''}`, { admin: true })
      .then((d) => setItems(d.items))
      .catch((e) => { setItems([]); notify(e.message, 'error'); });
  }, [filter, notify]);
  useEffect(load, [load]);

  const changeStatus = async (request, status) => {
    try {
      const updated = await api(`/requests/${request.id}`, { method: 'PATCH', body: { status }, admin: true });
      setSelected((s) => s && updated);
      notify('Статус обновлён');
      load();
      onChange();
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  const remove = async () => {
    try {
      await api(`/requests/${toDelete.id}`, { method: 'DELETE', admin: true });
      notify('Заявка удалена');
      setSelected(null);
      load();
      onChange();
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  const statusSelect = (r) => (
    <select value={r.status} aria-label={`Статус заявки от ${r.name}`} className={`status status--${r.status}`}
      onChange={(e) => changeStatus(r, e.target.value)}>
      {Object.entries(STATUSES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
    </select>
  );

  return (
    <>
      <div className="admin__head">
        <h1>Заявки</h1>
        <button type="button" className="btn btn--small btn--ghost" onClick={() => { load(); onChange(); }}>Обновить</button>
      </div>
      <div className="tabs admin__filter" role="group" aria-label="Фильтр по статусу">
        {[['', 'Все'], ...Object.entries(STATUSES)].map(([value, label]) => (
          <button key={value} type="button" className="tab" aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>
        ))}
      </div>
      {!items && <p>Загрузка…</p>}
      {items?.length === 0 && <p>Заявок пока нет.</p>}
      {items?.length > 0 && (
        <table className="table">
          <thead>
            <tr><th>Дата</th><th>Имя</th><th>Email</th><th>Услуга</th><th>Бюджет</th><th>Статус</th></tr>
          </thead>
          <tbody>
            {items.map((r) => (
              // клик по строке открывает заявку; с клавиатуры — кнопка с именем
              <tr key={r.id} className="clickable" onClick={(e) => !e.target.closest('select') && setSelected(r)}>
                <td data-label="Дата">{date(r.createdAt)}</td>
                <td data-label="Имя"><button type="button" className="link">{r.name}</button></td>
                <td data-label="Email">{r.email}</td>
                <td data-label="Услуга">{r.service || '—'}</td>
                <td data-label="Бюджет">{r.budget || '—'}</td>
                <td data-label="Статус">{statusSelect(r)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {selected && (
        <Modal onClose={() => setSelected(null)} label={`Заявка от ${selected.name}`}>
          <h2 className="modal__title">Заявка от {selected.name}</h2>
          <dl className="details">
            <dt>Дата</dt><dd>{date(selected.createdAt)}</dd>
            <dt>Email</dt><dd><a href={`mailto:${selected.email}`}>{selected.email}</a></dd>
            <dt>Телефон</dt><dd>{selected.phone || '—'}</dd>
            <dt>Услуга</dt><dd>{selected.service || '—'}</dd>
            <dt>Бюджет</dt><dd>{selected.budget || '—'}</dd>
            <dt>Задача</dt><dd className="details__message">{selected.message}</dd>
            <dt>Статус</dt><dd>{statusSelect(selected)}</dd>
          </dl>
          <div className="actions modal__actions">
            <button type="button" className="btn btn--small btn--danger" onClick={() => setToDelete(selected)}>Удалить</button>
            <button type="button" className="btn btn--small btn--ghost" onClick={() => setSelected(null)}>Закрыть</button>
          </div>
        </Modal>
      )}
      {toDelete && <Confirm title="Удалить заявку?" text={`Заявка от ${toDelete.name} будет удалена без возможности восстановления.`} onConfirm={remove} onClose={() => setToDelete(null)} />}
    </>
  );
}
