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

Для TonConnect production-домен в `public/tonconnect-manifest.json` настроен как `https://kardstart.vercel.app`, а иконка обслуживается из `/tonconnect-icon.svg`. После подключения другого домена обновите оба URL или задайте production URL манифеста в `VITE_TONCONNECT_MANIFEST_URL`. Чтобы формировать реферальные ссылки Telegram, задайте `VITE_TELEGRAM_BOT_USERNAME` без символа `@`; без него используется fallback-ссылка на приложение.

### Telegram и Supabase

1. Выполните миграции `supabase/migrations/20261220170000_game_schema.sql`, `supabase/migrations/003_ton_deposits.sql` и `supabase/migrations/004_security_hardening.sql` в Supabase SQL Editor. Миграция 004 сбрасывает старые активные ставки, поскольку прежний код не резервировал средства; новые ставки атомарно удерживают баланс и возвращают его при перебивании. Клиентские RLS-политики разрешают только чтение публичных лотов/рейдов и собственного профиля/карт при наличии доверенного `app_metadata.telegram_id`; игровые мутации и зачисление TON доступны только серверной роли.
2. В Vercel задайте серверные переменные `TELEGRAM_BOT_TOKEN`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` и `TREASURY_TON_ADDRESS` (дружественный TON-адрес казны `EQ...` или `UQ...`). Никогда не задавайте service-role key с префиксом `VITE_`.
3. Курс TON/USD загружается с CoinGecko с резервом на Binance. При необходимости задайте `TON_USD_PRICE` как последний резервный серверный курс; `TONAPI_TOKEN` и `TONCENTER_API_KEY` необязательны, они повышают лимиты публичных обозревателей. Роуты `/api/ton/intent` и `/api/ton/verify` создают привязанный к Telegram депозит и подтверждают точное входящее сообщение в сети до единовременного зачисления; `/api/ton/verify` ограничен 30 запросами в минуту на пользователя.
4. Задайте `VITE_SUPABASE_URL` для клиентской индикации подключённого режима. Сервер проверяет HMAC-SHA256 `initData` и `auth_date` при каждом запросе.

Верифицированный API синхронизирует профиль и карточки, выдачу ежедневной награды, настройки звука и адрес TON Connect. Баланс, ставки аукциона и удары по рейдовому боссу проходят через серверные RPC-функции. Без Telegram initData/Supabase интерфейс показывает статус демо-режима; при настроенном, но недоступном backend игровые операции блокируются вместо локального успешного fallback.

## Структура

- `src/App.tsx` — маршрутизация вкладок, профиль и компоновка приложения.
- `src/components/` — TopBar, профиль с привязкой email и настройками, баннер события, таймер сундука, прогресс, награды за вход, задания, быстрые действия и заглушки вкладок.
- `src/data/mockHome.ts` и `src/types/game.ts` — типизированные мок-данные игрока и главного экрана.
- `src/hooks/useGameStore.ts` — состояние игры с Supabase-синхронизацией и локальным мок-fallback.
- `src/services/gameApi.ts` — типизированный клиент Vercel API.
- `api/session.ts` — верификация Telegram initData и защищённые серверные действия.
- `api/ton/` и `api/_lib/` — TON Connect intent/verification, TON-провайдеры и общая проверка Telegram initData.
- `supabase/migrations/` — таблицы, read policies RLS и серверные RPC.
- `src/hooks/useCountdown.ts` — переиспользуемый таймер события и бесплатного сундука.
- `src/hooks/useTelegram.ts` — инициализация Telegram Web App и чтение пользователя с браузерным fallback.
- `src/index.css` — Tailwind, тёмная RPG-палитра и мобильные safe-area стили.
- `src/main.tsx` — точка входа и TonConnect UI provider.
- `public/tonconnect-manifest.json` и `public/tonconnect-icon.svg` — манифест и иконка TON Connect.
