import { useEffect } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { usePageMeta } from '../hooks/usePageMeta.js';
import RequestForm from '../components/RequestForm.jsx';
import { CONTACTS } from '../content.js';

export default function Contacts() {
  usePageMeta('Контакты и заявка', 'Расскажите о проекте: ответим в течение дня.');
  const [params] = useSearchParams();
  const { hash, key } = useLocation();
  const service = params.get('service') ?? '';

  useEffect(() => {
    if (hash !== '#form') return undefined;
    const timer = setTimeout(() => document.getElementById('form')?.scrollIntoView({ behavior: 'smooth' }), 80);
    return () => clearTimeout(timer);
  }, [hash, key]);

  return (
    <section className="section container">
      <h1>Контакты</h1>
      <div className="contacts">
        <div>
          <dl className="contact-list">
            <dt>Email</dt><dd><a href={`mailto:${CONTACTS.email}`}>{CONTACTS.email}</a></dd>
            <dt>Телефон</dt><dd><a href={`tel:${CONTACTS.phone.replace(/[^+\d]/g, '')}`}>{CONTACTS.phone}</a></dd>
            <dt>Адрес</dt><dd>{CONTACTS.address}</dd>
            <dt>Часы работы</dt><dd>{CONTACTS.hours}</dd>
          </dl>
          <iframe
            className="map"
            title="Карта: как нас найти"
            src={`https://maps.google.com/maps?q=${encodeURIComponent('Алматы, проспект Абылай хана, 58')}&z=16&output=embed`}
            height="320"
            loading="lazy"
          />
        </div>
        <div id="form" className="form-card">
          <h2>Обсудить проект</h2>
          <RequestForm key={service} initialService={service} />
        </div>
      </div>
    </section>
  );
}
