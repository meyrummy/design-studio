// Общие элементы панели: уведомления и подтверждение удаления
import { createContext, useCallback, useContext, useState } from 'react';
import Modal from '../components/Modal.jsx';

const NotifyContext = createContext(() => {});
export const useNotify = () => useContext(NotifyContext);

export function Notifications({ children }) {
  const [items, setItems] = useState([]);
  const notify = useCallback((text, type = 'ok') => {
    const id = Math.random();
    setItems((list) => [...list, { id, text, type }]);
    setTimeout(() => setItems((list) => list.filter((i) => i.id !== id)), 4500);
  }, []);

  return (
    <NotifyContext.Provider value={notify}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map((i) => <p key={i.id} className={`toast toast--${i.type}`}>{i.text}</p>)}
      </div>
    </NotifyContext.Provider>
  );
}

export function Confirm({ title, text, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  return (
    <Modal onClose={onClose} label={title}>
      <h2 className="modal__title">{title}</h2>
      <p>{text}</p>
      <div className="actions modal__actions">
        <button type="button" className="btn btn--small btn--danger" disabled={busy}
          onClick={async () => { setBusy(true); await onConfirm(); onClose(); }}>Удалить</button>
        <button type="button" className="btn btn--small btn--ghost" onClick={onClose}>Отмена</button>
      </div>
    </Modal>
  );
}
