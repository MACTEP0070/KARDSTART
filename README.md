# Kardstart Telegram Mini App

Telegram Mini App на Vite, React, TypeScript и Tailwind CSS. Главный экран оформлен в стиле тёмного фэнтези; домашние данные типизированы и пока хранятся локально.

## Разработка

```bash
npm install
npm run dev
```

Production-сборка: `npm run build`.

## Деплой на Vercel

Импортируйте репозиторий в Vercel. Команда сборки — `npm run build`, директория вывода — `dist`. Файл `vercel.json` включает SPA rewrite.

Для TonConnect укажите production URL манифеста в переменной `VITE_TONCONNECT_MANIFEST_URL` и обновите `public/tonconnect-manifest.json` полями своего приложения. Пока адреса не настроены, используется безопасная заглушка `example.com`.

## Структура

- `src/App.tsx` — маршрутизация вкладок, профиль и компоновка приложения.
- `src/components/` — TopBar, баннер события, таймер сундука, прогресс, награды за вход, задания, быстрые действия и заглушки вкладок.
- `src/data/mockHome.ts` и `src/types/game.ts` — типизированные мок-данные игрока и главного экрана.
- `src/hooks/useGameStore.ts` — локальное состояние игры и получение наград; его можно заменить Supabase-адаптером.
- `src/hooks/useCountdown.ts` — переиспользуемый таймер события и бесплатного сундука.
- `src/hooks/useTelegram.ts` — инициализация Telegram Web App и чтение пользователя с браузерным fallback.
- `src/index.css` — Tailwind, тёмная RPG-палитра и мобильные safe-area стили.
- `src/main.tsx` — точка входа и TonConnect UI provider.
- `public/tonconnect-manifest.json` — заглушка манифеста TON Connect.
