import { Link } from 'react-router-dom';
import { usePageMeta } from '../hooks/usePageMeta.js';
import Reveal from '../components/Reveal.jsx';
import Cta from '../components/Cta.jsx';
import { SERVICES } from '../content.js';

export default function Services() {
  usePageMeta('Услуги и цены', 'Услуги дизайн-студии: что входит, сроки и стоимость.');
  return (
    <>
      <section className="section container">
        <h1>Услуги</h1>
        <p className="lead">Берём задачу целиком или подключаемся на отдельный этап.</p>
        <div className="service-list">
          {SERVICES.map((s) => (
            <Reveal key={s.title} className="service-row">
              <div>
                <h2>{s.title}</h2>
                <p>{s.text}</p>
              </div>
              <ul>{s.includes.map((item) => <li key={item}>{item}</li>)}</ul>
              <div className="service-row__price">
                <b>{s.price}</b>
                <span>Срок: {s.term}</span>
                <Link className="btn" to={`/contacts?service=${encodeURIComponent(s.title)}#form`} aria-label={`Заказать услугу «${s.title}»`}>Заказать</Link>
              </div>
            </Reveal>
          ))}
        </div>
      </section>
      <Cta />
    </>
  );
}
