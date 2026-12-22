// Обёртка над fetch: JSON, токен администратора и понятные ошибки
const TOKEN_KEY = 'studio-token';

export const auth = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  constructor(message, status, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

export async function api(url, { method = 'GET', body, signal, admin = false } = {}) {
  const headers = {};
  const isForm = body instanceof FormData;
  if (body && !isForm) headers['Content-Type'] = 'application/json';
  if (admin && auth.get()) headers.Authorization = `Bearer ${auth.get()}`;

  let response;
  try {
    response = await fetch(`/api${url}`, {
      method,
      headers,
      signal,
      body: body && !isForm ? JSON.stringify(body) : body,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError('Нет связи с сервером. Проверьте подключение.', 0);
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (admin && response.status === 401) {
      auth.clear();
      window.dispatchEvent(new Event('auth:expired'));
    }
    throw new ApiError(data.error || 'Ошибка сервера', response.status, data.fields);
  }
  return data;
}
