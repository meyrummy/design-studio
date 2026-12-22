// Названия категорий берутся из API один раз и кэшируются
import { useEffect, useState } from 'react';
import { api } from '../api.js';

let cache;
function loadCategories() {
  cache ??= api('/categories').catch((error) => {
    cache = undefined;
    throw error;
  });
  return cache;
}

export function useCategoryName() {
  const [list, setList] = useState([]);
  useEffect(() => {
    loadCategories().then(setList).catch(() => {});
  }, []);
  return (slug) => list.find((c) => c.slug === slug)?.name ?? '';
}
