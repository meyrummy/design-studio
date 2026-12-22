import { Link } from 'react-router-dom';
import { useCategoryName } from '../hooks/useCategories.js';

export default function ProjectCard({ project, eager = false, heading: Heading = 'h3' }) {
  const categoryName = useCategoryName();
  return (
    <Link to={`/works/${project.slug}`} className="card">
      <div className="card__media">
        <img src={project.cover} alt={`Обложка проекта «${project.title}»`} width="800" height="600"
          loading={eager ? 'eager' : 'lazy'} />
        <p className="card__over">{project.shortDescription}</p>
      </div>
      <div className="card__info">
        <Heading>{project.title}</Heading>
        <span className="chip">{categoryName(project.category)}</span>
      </div>
    </Link>
  );
}
