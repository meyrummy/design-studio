import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import Logo from '../components/Logo.jsx';
import { useNotify } from './ui.jsx';

export default function Login({ onLogin }) {
  const notify = useNotify();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const body = Object.fromEntries(new FormData(e.currentTarget));
      const { token } = await api('/auth/login', { method: 'POST', body });
      onLogin(token);
    } catch (err) {
      setError(err.message);
      notify(err.message, 'error');
      setBusy(false);
    }
  };

  return (
    <main className="login">
      <form className="form-card form" onSubmit={submit}>
        <Logo />
        <h1>Вход в панель</h1>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="username" required />
        </div>
        <div className="field">
          <label htmlFor="password">Пароль</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required />
        </div>
        {error && <p className="notice notice--error" role="alert">{error}</p>}
        <button type="submit" className="btn" disabled={busy}>{busy ? 'Входим…' : 'Войти'}</button>
        <Link to="/">← Вернуться на сайт</Link>
      </form>
    </main>
  );
}
