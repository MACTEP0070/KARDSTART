/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_TONCONNECT_MANIFEST_URL?: string
  readonly VITE_TELEGRAM_BOT_USERNAME?: string
  readonly VITE_SUPABASE_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
