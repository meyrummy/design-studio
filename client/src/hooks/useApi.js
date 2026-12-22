// Загрузка данных с состояниями «загрузка / ошибка» и кнопкой «Повторить»
import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';

export function useApi(url) {
  const [state, setState] = useState({ url: null, data: null, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState({ url, data: null, error: null });
    api(url, { signal: controller.signal })
      .then((data) => setState({ url, data, error: null }))
      .catch((error) => {
        if (error.name !== 'AbortError') setState({ url, data: null, error });
      });
    return () => controller.abort();
  }, [url, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  // пока ответ для нового адреса не пришёл, старые данные не показываем
  const fresh = state.url === url;
  const data = fresh ? state.data : null;
  const error = fresh ? state.error : null;
  return { data, error, loading: !data && !error, retry };
}
