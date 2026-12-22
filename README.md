# Arté Studio — сайт-портфолио дизайн-студии

Клиент-серверное веб-приложение вымышленной дизайн-студии: публичный сайт с портфолио и формой заявки, REST API и панель управления, в которой сотрудники добавляют работы и обрабатывают заявки без изменения кода. Все названия, люди, клиенты и работы вымышлены.

## Технологии

- **Сервер:** Node.js, Express 5, SQLite (встроенный модуль `node:sqlite`), JWT, bcrypt (`bcryptjs`), multer и sharp (загрузка и сжатие изображений), express-rate-limit
- **Клиент:** React 19, React Router, Vite, обычный CSS; шрифты Cormorant Garamond и Manrope лежат в проекте
- **Тесты:** встроенный `node:test`

## Установка и запуск

Нужен **Node.js 22.13 или новее** (подойдёт текущая LTS-версия).

```bash
npm install
npm start
```

Сайт: <http://localhost:3000>, панель управления: <http://localhost:3000/admin>.

`npm start` сам создаёт `.env` из `.env.example` (со случайным `JWT_SECRET`), собирает клиент и запускает сервер. При первом запуске создаются администратор и 20 работ.

## Вход в панель

| Email | Пароль |
|---|---|
| `admin@example.com` | `demo-password-123` |

Это демонстрационные значения из `.env.example`. Администратор создаётся из `.env` только в пустой базе: чтобы сменить пароль, измените `.env` и удалите папку `data/` (вместе с ней удалятся все данные).

## Другие команды

| Команда | Что делает |
|---|---|
| `npm test` | тесты API на временной базе |
| `npm run dev:server` и `npm run dev:client` | разработка: два терминала, сайт на <http://localhost:5173> (сначала один раз `npm run setup`) |
| `npm run build` | только сборка клиента |

## Описание API

Все ответы в JSON. Ошибка: `{ "error": "текст", "fields": { "поле": "что не так" } }` (`fields` есть только у ошибок проверки данных). Коды: 400, 401, 404, 409, 429, 500.

### Публичные эндпоинты

| Метод | Адрес | Назначение |
|---|---|---|
| GET | `/api/projects` | Список работ. Параметры: `category`, `featured=true`, `q` (название и теги), `page`, `limit` (по умолчанию 9, максимум 100). Ответ: `{ items, total, page, limit, pages }` |
| GET | `/api/projects/:slug` | Одна работа, плюс `related` (до 3 из той же категории), `prev`, `next` |
| GET | `/api/categories` | `[{ slug, name, count }]` |
| POST | `/api/requests` | Заявка: `name`, `email`, `message` (от 10 символов) обязательны; `phone`, `service`, `budget` по желанию. Не более 5 запросов в минуту с одного IP (считаются и отклонённые) |

### Эндпоинты панели

Кроме входа, требуют заголовок `Authorization: Bearer <токен>`.

| Метод | Адрес | Назначение |
|---|---|---|
| POST | `/api/auth/login` | `{ email, password }` → `{ token, email }` (не более 10 попыток в минуту) |
| POST | `/api/projects` | Добавить работу |
| PUT | `/api/projects/:id` | Изменить работу (передаются все поля) |
| DELETE | `/api/projects/:id` | Удалить работу |
| POST | `/api/upload` | `multipart/form-data`, поле `image`: jpg, png, webp до 5 МБ → `{ path }` |
| GET | `/api/requests` | Заявки, фильтр `status=new\|in_progress\|done` → `{ items, newCount }` |
| PATCH | `/api/requests/:id` | `{ status }` |
| DELETE | `/api/requests/:id` | Удалить заявку |

Поля работы: `title`, `slug`, `category`, `cover` (обязательны), `client`, `year`, `shortDescription` (до 150), `description`, `images[]`, `tags[]`, `isFeatured`. Категории: `branding`, `web`, `ui-ux`, `print`, `motion`.

Пример:

```bash
curl "http://localhost:3000/api/projects?category=branding&limit=2"
```

## Как устроен проект

```
server/
  index.js, app.js    запуск и сборка приложения, обработка ошибок
  routes/             адреса API
  controllers/        приём запроса и отправка ответа
  services/           проверка данных, логика, SQL-запросы
  middleware/         проверка токена, загрузка файлов
  db/                 таблицы и начальные данные
  seed-images/        изображения начальных работ
client/src/
  pages/              страницы сайта
  admin/              панель управления
  components/, hooks/ общие части
  content.js          тексты: услуги, команда, контакты
scripts/              создание .env и генератор изображений
tests/                тесты API
```

Путь запроса: маршрут → (проверка токена) → контроллер → сервис → база.

- **Авторизация.** Пароль хранится как bcrypt-хеш. После входа сервер выдаёт JWT на 8 часов, клиент хранит его в `localStorage`; при ответе 401 возвращает на страницу входа.
- **Поиск.** У каждой работы есть скрытое поле `searchText` (название и теги в нижнем регистре), потому что SQLite сам не меняет регистр кириллицы.
- **SEO.** `title` и `description` подставляет сервер (`pageService.js`), а при переходах внутри сайта их обновляет клиент.
- **Изображения.** Нарисованы скриптом `scripts/generate_images.py` (HTML и SVG, снятые в браузере), поэтому чужих картинок в проекте нет. Загруженные через панель файлы переводятся в webp и лежат в `server/uploads/`.

## Скриншоты

### Главная
![Главная](docs/screenshots/home.jpg)

### Портфолио
![Портфолио](docs/screenshots/works.jpg)

### Страница работы
![Страница работы](docs/screenshots/project.jpg)

### Панель управления
![Панель управления](docs/screenshots/admin.jpg)

### Телефон
<img src="docs/screenshots/mobile.jpg" alt="Главная на телефоне" width="300">
