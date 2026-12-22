import { usePageMeta } from '../hooks/usePageMeta.js';
import Reveal from '../components/Reveal.jsx';
import Cta from '../components/Cta.jsx';
import { TEAM } from '../content.js';

export default function About() {
  usePageMeta('О студии', 'История, подход и команда дизайн-студии «Лисий кернинг».');
  return (
    <>
      <section className="section container">
        <h1>О студии</h1>
        <div className="about">
          <Reveal>
            <h2>История</h2>
            <p>В 2018 году двое дизайнеров переверстали меню кофейни за ужин и банку кофе. Клиент заметил, что буквы в названии наконец «не разбегаются», и привёл соседей.</p>
            <p>Так появился «Лисий кернинг»: маленькая команда, которая берётся за бренды, сайты и приложения и не делит детали на важные и неважные.</p>
          </Reveal>
          <Reveal delay={120}>
            <h2>Подход</h2>
            <p>Сначала задача, потом картинка. Мы спрашиваем, что должно измениться для клиента, и проверяем решение на людях, а не только на презентации.</p>
            <p>Один проект ведёт постоянная команда: вы всегда знаете, кто отвечает за результат.</p>
          </Reveal>
        </div>
      </section>
      <section className="section container">
        <h2>Команда</h2>
        <ul className="team">
          {TEAM.map((m, i) => (
            <Reveal as="li" key={m.name} delay={i * 90}>
              <img src={m.photo} alt={`Портрет: ${m.name}`} width="800" height="800" loading="lazy" />
              <h3>{m.name}</h3>
              <p>{m.role}</p>
            </Reveal>
          ))}
        </ul>
      </section>
      <Cta />
    </>
  );
}
