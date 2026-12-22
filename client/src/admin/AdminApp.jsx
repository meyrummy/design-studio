// Панель управления: без токена показывается только страница входа
import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { api, auth } from '../api.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import Logo from '../components/Logo.jsx';
import Login from './Login.jsx';
import ProjectsAdmin from './ProjectsAdmin.jsx';
import ProjectForm from './ProjectForm.jsx';
import RequestsAdmin from './RequestsAdmin.jsx';
import { Notifications } from './ui.jsx';
import './admin.css';

export default function AdminApp() {
  usePageMeta('Панель управления', 'Служебный раздел сайта.');
  const [token, setToken] = useState(auth.get());
  const [newCount, setNewCount] = useState(0);
  const { pathname } = useLocation();

  useEffect(() => {
    const onExpired = () => setToken(null);
    window.addEventListener('auth:expired', onExpired);
    return () => window.removeEventListener('auth:expired', onExpired);
  }, []);

  // счётчик новых заявок: при переходах и раз в 30 секунд (заодно проверяет токен)
  const refreshCount = useCallback(() => {
    api('/requests?status=new', { admin: true }).then((d) => setNewCount(d.newCount)).catch(() => {});
  }, []);
  useEffect(() => {
    if (!token) return undefined;
    refreshCount();
    const timer = setInterval(refreshCount, 30_000);
    return () => clearInterval(timer);
  }, [token, pathname, refreshCount]);

  if (!token) {
    return <Notifications><Login onLogin={(t) => { auth.set(t); setToken(t); }} /></Notifications>;
  }

  return (
    <Notifications>
      <div className="admin">
        <aside className="admin__side">
          <Link to="/" className="admin__logo"><Logo /></Link>
          <nav aria-label="Разделы панели">
            <NavLink to="/admin" end>Работы</NavLink>
            <NavLink to="/admin/requests">
              Заявки {newCount > 0 && <span className="badge" aria-label={`новых: ${newCount}`}>{newCount}</span>}
            </NavLink>
          </nav>
          <button type="button" className="btn btn--small btn--ghost" onClick={() => { auth.clear(); setToken(null); }}>Выйти</button>
        </aside>
        <main className="admin__main">
          <Routes>
            <Route index element={<ProjectsAdmin />} />
            <Route path="new" element={<ProjectForm key="new" />} />
            <Route path="edit/:id" element={<ProjectForm />} />
            <Route path="requests" element={<RequestsAdmin onChange={refreshCount} />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Routes>
        </main>
      </div>
    </Notifications>
  );
}
