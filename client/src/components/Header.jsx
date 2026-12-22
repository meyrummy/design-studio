import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import Logo from './Logo.jsx';

const LINKS = [
  ['/', 'Главная'],
  ['/works', 'Работы'],
  ['/services', 'Услуги'],
  ['/about', 'О студии'],
  ['/contacts', 'Контакты'],
];

export default function Header() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <header className="header">
      <div className="container header__row">
        <Link to="/" className="header__logo" aria-label="Лисий кернинг — на главную">
          <Logo />
        </Link>
        <button type="button" className="burger" aria-expanded={open} aria-controls="menu"
          aria-label={open ? 'Закрыть меню' : 'Открыть меню'} onClick={() => setOpen(!open)}>
          <span /><span /><span />
        </button>
        <nav id="menu" className={`menu ${open ? 'menu--open' : ''}`} aria-label="Основное меню">
          {LINKS.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'} className="menu__link" onClick={() => setOpen(false)}>
              {label}
            </NavLink>
          ))}
          <Link to="/contacts#form" className="btn btn--small" onClick={() => setOpen(false)}>Обсудить проект</Link>
        </nav>
      </div>
    </header>
  );
}
