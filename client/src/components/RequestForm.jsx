// Форма заявки: проверка до отправки, блокировка кнопки, сообщения о результате
import { useState } from 'react';
import { api } from '../api.js';
import { BUDGETS, SERVICES } from '../content.js';

const EMPTY = { name: '', email: '', phone: '', service: '', budget: '', message: '', consent: false };

function check(v) {
  const errors = {};
  if (!v.name.trim()) errors.name = 'Напишите, как к вам обращаться';
  if (!v.email.trim()) errors.email = 'Укажите email для ответа';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) errors.email = 'Email должен выглядеть как name@mail.ru';
  if (v.phone.trim() && !/^[+\d][\d\s()-]{5,24}$/.test(v.phone.trim())) errors.phone = 'Только цифры, пробелы, скобки и дефисы';
  if (v.message.trim().length < 10) errors.message = 'Расскажите о задаче хотя бы в 10 символах';
  if (!v.consent) errors.consent = 'Без согласия мы не можем принять заявку';
  return errors;
}

export default function RequestForm({ initialService = '' }) {
  const [values, setValues] = useState({ ...EMPTY, service: initialService });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ type: 'idle' });
  const sending = status.type === 'sending';

  const onChange = (e) => {
    const { name, value, type, checked } = e.target;
    setValues((v) => ({ ...v, [name]: type === 'checkbox' ? checked : value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const found = check(values);
    setErrors(found);
    if (Object.keys(found).length) {
      form.elements[Object.keys(found)[0]].focus();
      return;
    }
    setStatus({ type: 'sending' });
    try {
      const { consent, ...body } = values;
      await api('/requests', { method: 'POST', body });
      setValues(EMPTY);
      setStatus({ type: 'success' });
    } catch (error) {
      // введённые данные остаются в форме
      setErrors(error.fields ?? {});
      setStatus({ type: 'error', message: error.message });
    }
  };

  const field = (name, label, control) => (
    <div className={`field ${errors[name] ? 'field--error' : ''}`}>
      <label htmlFor={name}>{label}</label>
      {control({
        id: name, name, value: values[name], onChange,
        'aria-invalid': Boolean(errors[name]),
        'aria-describedby': errors[name] ? `${name}-error` : undefined,
      })}
      {errors[name] && <p id={`${name}-error`} className="field__error">{errors[name]}</p>}
    </div>
  );

  return (
    <form className="form" onSubmit={onSubmit} noValidate>
      <div className="form__row">
        {field('name', 'Имя *', (p) => <input {...p} autoComplete="name" maxLength={100} />)}
        {field('email', 'Email *', (p) => <input {...p} type="email" autoComplete="email" maxLength={150} />)}
      </div>
      <div className="form__row">
        {field('phone', 'Телефон', (p) => <input {...p} type="tel" autoComplete="tel" maxLength={25} />)}
        {field('service', 'Услуга', (p) => (
          <select {...p}>
            <option value="">Выберите услугу</option>
            {SERVICES.map((s) => <option key={s.title}>{s.title}</option>)}
          </select>
        ))}
      </div>
      {field('budget', 'Примерный бюджет', (p) => (
        <select {...p}>
          <option value="">Выберите вариант</option>
          {BUDGETS.map((b) => <option key={b}>{b}</option>)}
        </select>
      ))}
      {field('message', 'Описание задачи *', (p) => <textarea {...p} rows={5} maxLength={3000} />)}

      <div className={`field ${errors.consent ? 'field--error' : ''}`}>
        <label className="check">
          <input type="checkbox" name="consent" checked={values.consent} onChange={onChange} aria-invalid={Boolean(errors.consent)} />
          <span>Согласен на обработку персональных данных *</span>
        </label>
        {errors.consent && <p className="field__error">{errors.consent}</p>}
        <details>
          <summary>Как мы используем данные</summary>
          <p>Имя и контакты нужны только для ответа на заявку. Мы не передаём их третьим лицам и удаляем по вашей просьбе.</p>
        </details>
      </div>

      <button type="submit" className="btn" disabled={sending}>{sending ? 'Отправляем…' : 'Отправить заявку'}</button>
      <div aria-live="polite">
        {status.type === 'success' && <p className="notice notice--ok">Спасибо! Мы свяжемся с вами в течение дня.</p>}
        {status.type === 'error' && <p className="notice notice--error">Заявка не отправлена. {status.message}</p>}
      </div>
    </form>
  );
}
