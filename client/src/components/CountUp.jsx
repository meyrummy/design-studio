// Число «набегает», когда блок становится виден
import { useEffect, useState } from 'react';
import { useInView } from './Reveal.jsx';

export default function CountUp({ value, suffix = '' }) {
  const [ref, seen] = useInView(0.6);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (!seen) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setCurrent(value);
      return undefined;
    }
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const t = Math.min(Math.max((now - start) / 1600, 0), 1);
      setCurrent(Math.round(value * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [seen, value]);

  return <span ref={ref}>{current}{suffix}</span>;
}
