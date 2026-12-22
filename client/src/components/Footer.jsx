import { Link } from 'react-router-dom';
import { CONTACTS } from '../content.js';
import Logo from './Logo.jsx';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__grid">
        <div>
          <Logo />
          <p>Дизайн-студия полного цикла. Подгоняем всё, вплоть до расстояния между буквами.</p>
        </div>
        <div>
          <h2 className="footer__title">Контакты</h2>
          <a href={`mailto:${CONTACTS.email}`}>{CONTACTS.email}</a>
          <a href={`tel:${CONTACTS.phone.replace(/[^+\d]/g, '')}`}>{CONTACTS.phone}</a>
          <span>{CONTACTS.address}</span>
        </div>
        <div>
          <h2 className="footer__title">Мы в сети</h2>
          {CONTACTS.socials.map((s) => (
            <a key={s.name} href={s.url} target="_blank" rel="noreferrer">{s.name}</a>
          ))}
        </div>
      </div>
      <div className="container footer__bottom">
        <span>© {new Date().getFullYear()} «Лисий кернинг». Вымышленная студия, учебный проект.</span>
        <Link to="/admin">Вход для сотрудников</Link>
      </div>
    </footer>
  );
}
