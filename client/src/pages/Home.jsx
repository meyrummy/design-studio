import { Link } from 'react-router-dom';
import { useApi } from '../hooks/useApi.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import ProjectCard from '../components/ProjectCard.jsx';
import Reveal from '../components/Reveal.jsx';
import CountUp from '../components/CountUp.jsx';
import Cta from '../components/Cta.jsx';
import { ErrorState, Skeletons } from '../components/States.jsx';
import { SERVICES, STATS, STEPS } from '../content.js';

/** Буквы заголовка «съезжаются» из разрядки — это и есть кернинг */
function Kerned({ text, from = 0 }) {
  return (
    <span className="kerned" aria-hidden="true">
      {[...text].map((char, i) => (
        <span key={i} style={{ '--i': i + from, '--shift': i - text.length / 2 }}>{char}</span>
      ))}
    </span>
  );
}

function Hero() {
  return (
    <section className="hero">
      <div className="container">
        <p className="hero__kicker">Дизайн-студия · с 2018 года</p>
        <h1 className="hero__title" aria-label="Дизайн, где всё на месте">
          <Kerned text="Дизайн," />
          <Kerned text="где всё" from={7} />
          <span className="hero__accent">
            <Kerned text="на месте" from={14} />
            {/* кривая Безье с опорными точками */}
            <svg viewBox="0 0 600 70" preserveAspectRatio="none" aria-hidden="true">
              <path d="M5 50C150 5 300 75 595 22" pathLength="1" />
              <line x1="5" y1="50" x2="150" y2="5" />
              <circle cx="150" cy="5" r="5" />
              <rect x="0" y="45" width="10" height="10" />
              <rect x="590" y="17" width="10" height="10" />
            </svg>
          </span>
        </h1>
        <div className="hero__bottom">
          <p>Придумываем бренды, сайты и интерфейсы, в которых выверено всё — от идеи до расстояния между буквами.</p>
          <div className="actions">
            <Link to="/works" className="btn">Смотреть работы</Link>
            <Link to="/contacts#form" className="btn btn--ghost">Обсудить проект</Link>
          </div>
        </div>
      </div>
      <div className="ticker" aria-hidden="true">
        <div>{Array(2).fill('брендинг ✦ веб-дизайн ✦ ui/ux ✦ полиграфия ✦ моушн ✦ ').map((t, i) => <span key={i}>{t.repeat(2)}</span>)}</div>
      </div>
    </section>
  );
}

export default function Home() {
  usePageMeta('home', 'Брендинг, сайты, интерфейсы, полиграфия и моушн. Дизайн-студия «Лисий кернинг».');
  const { data, error, loading, retry } = useApi('/projects?featured=true&limit=6');

  return (
    <>
      <Hero />

      <section className="section container">
        <Reveal className="section__head">
          <h2>Избранные работы</h2>
          <Link to="/works" className="more">Всё портфолио →</Link>
        </Reveal>
        {loading && <Skeletons count={4} />}
        {error && <ErrorState message={error.message} onRetry={retry} />}
        {data && (
          <div className="grid grid--featured">
            {data.items.map((p, i) => <Reveal key={p.id} delay={(i % 2) * 120}><ProjectCard project={p} /></Reveal>)}
          </div>
        )}
      </section>

      <section className="section section--dark">
        <div className="container">
          <Reveal className="section__head">
            <h2>Услуги</h2>
            <Link to="/services" className="more">Цены и сроки →</Link>
          </Reveal>
          <div className="services-grid">
            {SERVICES.map((s, i) => (
              <Reveal key={s.title} delay={i * 80}>
                <Link to="/services" className="service-card">
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                  <span>{s.price}</span>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section container" aria-label="Студия в цифрах">
        <dl className="stats">
          {STATS.map((s) => (
            <div key={s.label}>
              <dt>{s.label}</dt>
              <dd><CountUp value={s.value} suffix={s.suffix} /></dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="section container">
        <Reveal className="section__head"><h2>Как мы работаем</h2></Reveal>
        <ol className="steps">
          {STEPS.map((s, i) => (
            <Reveal as="li" key={s.title} delay={i * 120}>
              <span className="steps__num">{i + 1}</span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </Reveal>
          ))}
        </ol>
      </section>

      <Cta />
    </>
  );
}
