# Дома и комнаты

Полнофункциональное приложение для поиска и аренды жилья. Frontend: React + Vite + TypeScript. Backend: NestJS 12, REST API, SQLite, bcryptjs и JWT Bearer. В проекте сохранён исходный NestJS корень; новое приложение расположено отдельно в `backend/` и `frontend/`.

## Возможности

- Каталог домов и комнат, поиск по городу и названию, адаптивные карточки, избранное в текущем сеансе, галерея объекта и расчёт цены по датам.
- Регистрация и вход по email и паролю, bcrypt-хеширование, двухчасовой JWT, проверка аккаунта и роли на защищённых маршрутах.
- Кабинет со своими бронированиями и статусами.
- Администратор: создание, редактирование и удаление объектов, доступность жилья и смена статуса бронирования.
- Бронирования проверяют даты, доступность жилья и пересечение с другими незакрытыми бронированиями.
- Персистентная SQLite база, seed с примерами объектов и тестовыми аккаунтами.

## Требования

Node.js 20+ и npm. Backend и frontend запускаются в отдельных терминалах.

## Запуск backend

```bash
cd backend
npm install
```

Скопируйте `.env.example` в `.env` и задайте собственный случайный `JWT_SECRET` длиной не менее 32 символов. База по умолчанию создаётся в `backend/data/homes.db`.

```bash
npm run seed
npm run start
```

API будет доступно на `http://localhost:3000/api`, интерактивная Swagger документация — на `http://localhost:3000/docs` (OpenAPI JSON: `/docs-json`). Команда `npm run start` компилирует TypeScript с метаданными Nest и запускает сервер; для проверки изменений в разработке используйте `npm run start:dev` в одном терминале и `npm run start:prod` после сборки в другом. Seed безопасно запускается повторно: тестовые аккаунты и примеры добавляются только при их отсутствии.

Тестовые аккаунты:

| Роль | Email | Пароль |
|---|---|---|
| ADMIN | `admin@example.com` | `Admin123!` |
| USER | `user@example.com` | `User123!` |

Поменяйте пароли и JWT secret перед использованием с реальными пользователями.

## Запуск frontend

```bash
cd frontend
npm install
npm run dev
```

Откройте `http://localhost:5173`. По умолчанию интерфейс обращается к `http://localhost:3000/api`. Другой адрес можно задать переменной `VITE_API_URL` в окружении Vite. Для сборки запустите `npm run build`.

## API

Все маршруты имеют префикс `/api`.

| Метод | Путь | Доступ |
|---|---|---|
| POST | `/auth/register` | Публичный |
| POST | `/auth/login` | Публичный |
| GET | `/auth/me` | USER / ADMIN |
| GET | `/listings`, `/listings/:id` | Публичный |
| POST | `/bookings/:listingId` | USER / ADMIN |
| GET | `/bookings/mine` | USER / ADMIN, только собственные брони |
| POST | `/admin/listings` | ADMIN |
| PATCH | `/admin/listings/:id` | ADMIN |
| PATCH | `/admin/listings/:id/availability` | ADMIN |
| DELETE | `/admin/listings/:id` | ADMIN |
| GET | `/admin/bookings` | ADMIN |
| PATCH | `/admin/bookings/:id/status` | ADMIN |

Защищённые запросы передают `Authorization: Bearer <accessToken>`. Валидация тел работает через глобальный Nest `ValidationPipe`; ошибки возвращаются стандартными JSON-ответами Nest.

## Структура

```text
backend/
  src/main.ts       запуск HTTP API, CORS и валидация
  src/module.ts     корневой Nest модуль
  src/service.ts    REST маршруты, бизнес-правила, guards и DTO
  src/store.ts      SQLite и схема базы
  src/seed.ts       тестовые аккаунты и начальный каталог
frontend/
  src/main.tsx      React UI и клиент REST API
  src/style.css     адаптивные стили
```

Список изображений в примерах использует публичные ссылки Unsplash. Для своих объектов администратор добавляет URL изображений из формы объекта.
