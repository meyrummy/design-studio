import { Link } from 'react-router-dom';
import Reveal from './Reveal.jsx';

export default function Cta() {
  return (
    <section className="section container">
      <Reveal className="cta">
        <h2>Есть задача? Давайте подгоним буквы.</h2>
        <p>Расскажите о проекте — ответим в течение дня и предложим первый шаг.</p>
        <Link to="/contacts#form" className="btn btn--dark">Обсудить проект</Link>
      </Reveal>
    </section>
  );
}
