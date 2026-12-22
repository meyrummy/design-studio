import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useApi } from '../hooks/useApi.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { useCategoryName } from '../hooks/useCategories.js';
import ProjectCard from '../components/ProjectCard.jsx';
import Lightbox from '../components/Lightbox.jsx';
import Reveal from '../components/Reveal.jsx';
import { ErrorState, Skeletons } from '../components/States.jsx';
import NotFound from './NotFound.jsx';

const HEADINGS = ['Задача', 'Решение', 'Результат'];

/** Абзацы описания; строки «Задача/Решение/Результат» становятся подзаголовками */
function Description({ text }) {
  return text.split('\n').filter((line) => line.trim()).map((line, i) =>
    HEADINGS.includes(line.trim()) ? <h2 key={i}>{line}</h2> : <p key={i}>{line}</p>);
}

export default function Project() {
  const { slug } = useParams();
  const { data: project, error, retry } = useApi(`/projects/${encodeURIComponent(slug)}`);
  const categoryName = useCategoryName();
  const [open, setOpen] = useState(null);
  usePageMeta(project?.title, project?.shortDescription);

  if (error?.status === 404) return <NotFound />;
  if (error) return <div className="section container"><ErrorState message={error.message} onRetry={retry} /></div>;
  if (!project) return <div className="section container"><Skeletons count={3} /></div>;

  return (
    <article>
      <header className="section container project-head">
        <Link to={`/works?category=${project.category}`} className="chip">{categoryName(project.category)}</Link>
        <h1>{project.title}</h1>
        <p className="lead">{project.shortDescription}</p>
        <dl className="facts">
          <div><dt>Клиент</dt><dd>{project.client || '—'}</dd></div>
          <div><dt>Год</dt><dd>{project.year}</dd></div>
          <div><dt>Теги</dt><dd>{project.tags.join(', ') || '—'}</dd></div>
        </dl>
      </header>

      <div className="container">
        <img className="project-cover" src={project.cover} alt={`Главное изображение проекта «${project.title}»`} width="1600" height="1200" />
      </div>

      <div className="section container prose"><Description text={project.description} /></div>

      {project.images.length > 0 && (
        <div className="container gallery">
          {project.images.map((src, i) => (
            <Reveal key={src} delay={i * 90}>
              <button type="button" onClick={() => setOpen(i)} aria-label={`Открыть изображение ${i + 1} на весь экран`}>
                <img src={src} alt={`${project.title}: изображение ${i + 1}`} loading="lazy" width="1600" height="1200" />
              </button>
            </Reveal>
          ))}
        </div>
      )}
      {open !== null && <Lightbox images={project.images} index={open} title={project.title} onChange={setOpen} onClose={() => setOpen(null)} />}

      {project.related.length > 0 && (
        <section className="section container">
          <h2>Другие работы</h2>
          <div className="grid">
            {project.related.map((p) => <ProjectCard key={p.slug} project={p} />)}
          </div>
        </section>
      )}

      <nav className="container pager" aria-label="Соседние работы">
        <Link to={`/works/${project.prev.slug}`}><span>← Предыдущая работа</span><b>{project.prev.title}</b></Link>
        <Link to={`/works/${project.next.slug}`}><span>Следующая работа →</span><b>{project.next.title}</b></Link>
      </nav>
    </article>
  );
}
