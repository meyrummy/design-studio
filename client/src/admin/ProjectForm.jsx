// Добавление и редактирование работы с загрузкой изображений
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useApi } from '../hooks/useApi.js';
import { fetchAllProjects } from './ProjectsAdmin.jsx';
import { useNotify } from './ui.jsx';

const EMPTY = {
  title: '', slug: '', category: '', client: '', year: new Date().getFullYear(),
  shortDescription: '', description: 'Задача\n\n\nРешение\n\n\nРезультат\n', cover: '', images: [], tags: '', isFeatured: false,
};

const TRANSLIT = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p',
  р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
};
const slugify = (s) =>
  [...s.toLowerCase()].map((c) => TRANSLIT[c] ?? c).join('').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export default function ProjectForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const notify = useNotify();
  const categories = useApi('/categories');
  const [values, setValues] = useState(id ? null : EMPTY);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [slugTouched, setSlugTouched] = useState(Boolean(id));

  useEffect(() => {
    if (!id) return;
    fetchAllProjects()
      .then((items) => {
        const found = items.find((p) => p.id === Number(id));
        if (!found) throw new Error('Работа не найдена');
        setValues({ ...found, tags: found.tags.join(', ') });
      })
      .catch((e) => { notify(e.message, 'error'); navigate('/admin'); });
  }, [id]);

  if (!values) return <p>Загрузка…</p>;

  const patch = (changes) => {
    setValues((v) => ({ ...v, ...(typeof changes === 'function' ? changes(v) : changes) }));
    setErrors({});
  };
  const onChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name === 'slug') setSlugTouched(true);
    patch({ [name]: type === 'checkbox' ? checked : value, ...(name === 'title' && !slugTouched && { slug: slugify(value) }) });
  };

  const upload = async (e, apply) => {
    const input = e.target;
    const files = [...input.files];
    setUploading(true);
    for (const file of files) {
      try {
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Разрешены только jpg, png и webp');
        if (file.size > 5 * 1024 * 1024) throw new Error('Файл больше 5 МБ');
        const body = new FormData();
        body.append('image', file);
        const { path } = await api('/upload', { method: 'POST', body, admin: true });
        patch((v) => apply(v, path));
        notify(`Загружено: ${file.name}`);
      } catch (error) {
        notify(`${file.name}: ${error.message}`, 'error');
      }
    }
    input.value = '';
    setUploading(false);
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const body = { ...values, tags: values.tags.split(',').map((t) => t.trim()).filter(Boolean) };
    try {
      await api(id ? `/projects/${id}` : '/projects', { method: id ? 'PUT' : 'POST', body, admin: true });
      notify(id ? 'Изменения сохранены' : 'Работа добавлена');
      navigate('/admin');
    } catch (error) {
      setErrors(error.fields ?? {});
      notify(error.message, 'error');
      setBusy(false);
    }
  };

  const field = (name, label, control) => (
    <div className={`field ${errors[name] ? 'field--error' : ''}`}>
      <label htmlFor={name}>{label}</label>
      {control ?? <input id={name} name={name} value={values[name]} onChange={onChange} />}
      {errors[name] && <p className="field__error">{errors[name]}</p>}
    </div>
  );

  return (
    <>
      <div className="admin__head">
        <h1>{id ? 'Редактирование' : 'Новая работа'}</h1>
        <Link to="/admin">← К списку</Link>
      </div>
      <form className="form form-card admin__form" onSubmit={submit} noValidate>
        <div className="form__row">
          {field('title', 'Название *')}
          {field('slug', 'Slug (адрес страницы) *')}
        </div>
        <div className="form__row">
          {field('category', 'Категория *', (
            <select id="category" name="category" value={values.category} onChange={onChange}>
              <option value="">Выберите</option>
              {categories.data?.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
            </select>
          ))}
          {field('client', 'Клиент')}
        </div>
        <div className="form__row">
          {field('year', 'Год', <input id="year" name="year" type="number" min="1990" max="2100" value={values.year} onChange={onChange} />)}
          {field('tags', 'Теги (через запятую)')}
        </div>
        {field('shortDescription', `Краткое описание (${values.shortDescription.length}/150)`,
          <textarea id="shortDescription" name="shortDescription" rows={2} maxLength={150} value={values.shortDescription} onChange={onChange} />)}
        {field('description', 'Подробное описание',
          <textarea id="description" name="description" rows={10} value={values.description} onChange={onChange} />)}

        {field('cover', 'Обложка *', (
          <>
            {values.cover && <img className="preview" src={values.cover} alt="Предпросмотр обложки" />}
            <input id="cover" type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading}
              onChange={(e) => upload(e, (v, path) => ({ cover: path }))} />
          </>
        ))}
        {field('images', 'Галерея (рекомендуется не менее 3 изображений)', (
          <>
            <ul className="previews">
              {values.images.map((src, i) => (
                <li key={`${src}-${i}`}>
                  <img src={src} alt={`Изображение галереи ${i + 1}`} />
                  <button type="button" aria-label={`Убрать изображение ${i + 1}`}
                    onClick={() => patch({ images: values.images.filter((_, n) => n !== i) })}>✕</button>
                </li>
              ))}
            </ul>
            <input id="images" type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={uploading}
              onChange={(e) => upload(e, (v, path) => ({ images: [...v.images, path] }))} />
          </>
        ))}
        <p className="hint">JPG, PNG или WebP до 5 МБ. Изображения автоматически сжимаются.</p>
        <label className="check">
          <input type="checkbox" name="isFeatured" checked={values.isFeatured} onChange={onChange} />
          Показывать на главной
        </label>
        <div className="actions">
          <button type="submit" className="btn" disabled={busy || uploading}>
            {uploading ? 'Загружаем файлы…' : busy ? 'Сохраняем…' : 'Сохранить'}
          </button>
          <Link to="/admin" className="btn btn--ghost">Отмена</Link>
        </div>
      </form>
    </>
  );
}
