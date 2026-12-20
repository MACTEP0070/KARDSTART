import { useEffect, useState } from 'react'

export interface TelegramUser {
  id: number
  first_name: string
  last_name?: string
  username?: string
  photo_url?: string
}

interface TelegramWebApp {
  initData?: string
  ready: () => void
  expand: () => void
  initDataUnsafe?: {
    user?: TelegramUser
  }
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: TelegramWebApp
    }
  }
}

export function useTelegram() {
  const [user, setUser] = useState<TelegramUser | null>(null)
  const [initData, setInitData] = useState('')

  useEffect(() => {
    const webApp = window.Telegram?.WebApp
    if (!webApp) return

    webApp.ready()
    webApp.expand()
    setUser(webApp.initDataUnsafe?.user ?? null)
    setInitData(webApp.initData ?? '')
  }, [])

  return { user, initData }
}
