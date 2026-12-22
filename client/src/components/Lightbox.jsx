// Полноэкранный просмотр галереи: стрелки, клавиши ← →, Esc
import { useEffect } from 'react';
import Modal from './Modal.jsx';

export default function Lightbox({ images, index, title, onChange, onClose }) {
  const step = (d) => onChange((index + d + images.length) % images.length);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <Modal onClose={onClose} label={`Галерея проекта «${title}»`} className="lightbox">
      <button type="button" className="lightbox__close" onClick={onClose} aria-label="Закрыть">✕</button>
      <button type="button" className="lightbox__arrow" onClick={() => step(-1)} aria-label="Предыдущее изображение">←</button>
      <img key={index} src={images[index]} alt={`${title}: изображение ${index + 1} из ${images.length}`} />
      <button type="button" className="lightbox__arrow lightbox__arrow--next" onClick={() => step(1)} aria-label="Следующее изображение">→</button>
      <p className="lightbox__count" aria-live="polite">{index + 1} / {images.length}</p>
    </Modal>
  );
}
