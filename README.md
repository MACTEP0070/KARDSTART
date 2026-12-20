# Kardstart Telegram Mini App

Telegram Mini App на Vite, React, TypeScript и Tailwind CSS. Интерфейс оформлен в стиле тёмного фэнтези. Без серверных переменных приложение работает на локальных мок-данных.

## Разработка

```bash
npm install
npm run dev
```

Production-сборка: `npm run build`.

## Деплой на Vercel

Импортируйте репозиторий в Vercel. Команда сборки — `npm run build`, директория вывода — `dist`. Файл `vercel.json` включает SPA rewrite.

Для TonConnect укажите production URL манифеста в переменной `VITE_TONCONNECT_MANIFEST_URL` и обновите `public/tonconnect-manifest.json` полями своего приложения. Пока адреса не настроены, используется безопасная заглушка `example.com`. Чтобы формировать реферальные ссылки Telegram, задайте `VITE_TELEGRAM_BOT_USERNAME` без символа `@`; без него используется fallback-ссылка на приложение.

### Telegram и Supabase

1. Выполните SQL-миграцию `supabase/migrations/20261220170000_game_schema.sql` в Supabase SQL Editor. Клиентские RLS-политики разрешают только чтение публичных лотов/рейдов и собственного профиля/карт при наличии доверенного `app_metadata.telegram_id`; игровые мутации доступны только серверной роли.
2. В Vercel задайте серверные переменные `TELEGRAM_BOT_TOKEN`, `SUPABASE_URL` и `SUPABASE_SERVICE_ROLE_KEY`. Никогда не задавайте service-role key с префиксом `VITE_`.
3. Задайте `VITE_SUPABASE_URL` для клиентской индикации подключённого режима. Сервер проверяет HMAC-SHA256 `initData` и `auth_date` при каждом запросе.

Верифицированный API синхронизирует профиль и карточки, выдачу ежедневной награды, настройки звука и адрес TON Connect. Баланс, ставки аукциона и удары по рейдовому боссу проходят через серверные RPC-функции. Без Telegram initData/Supabase интерфейс показывает статус демо-режима; при настроенном, но недоступном backend игровые операции блокируются вместо локального успешного fallback.

## Структура

- `src/App.tsx` — маршрутизация вкладок, профиль и компоновка приложения.
- `src/components/` — TopBar, профиль с привязкой email и настройками, баннер события, таймер сундука, прогресс, награды за вход, задания, быстрые действия и заглушки вкладок.
- `src/data/mockHome.ts` и `src/types/game.ts` — типизированные мок-данные игрока и главного экрана.
- `src/hooks/useGameStore.ts` — состояние игры с Supabase-синхронизацией и локальным мок-fallback.
- `src/services/gameApi.ts` — типизированный клиент Vercel API.
- `api/session.ts` — верификация Telegram initData и защищённые серверные действия.
- `supabase/migrations/` — таблицы, read policies RLS и серверные RPC.
- `src/hooks/useCountdown.ts` — переиспользуемый таймер события и бесплатного сундука.
- `src/hooks/useTelegram.ts` — инициализация Telegram Web App и чтение пользователя с браузерным fallback.
- `src/index.css` — Tailwind, тёмная RPG-палитра и мобильные safe-area стили.
- `src/main.tsx` — точка входа и TonConnect UI provider.
- `public/tonconnect-manifest.json` — заглушка манифеста TON Connect.
