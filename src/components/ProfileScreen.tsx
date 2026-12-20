import { useState, type FormEvent } from 'react'
import { useTonConnectUI, useTonWallet } from '@tonconnect/ui-react'
import { profileInfoSections } from '../data/mockHome'
import type { ProfileModalKey } from '../types/game'
import { Icon } from './Icons'

interface ProfileScreenProps {
  name: string
  title: string
  avatarUrl?: string
  username?: string
  telegramUserId?: number
  balanceUsd: number
  walletAddress: string | null
  email: string | null
  soundEnabled: boolean
  modal: ProfileModalKey | null
  onBack: () => void
  onToggleSound: () => void
  onOpenModal: (modal: ProfileModalKey) => void
  onCloseModal: () => void
  onBindEmail: (email: string) => void
  onToast: (message: string) => void
}

async function copyTextToClipboard(text: string) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch (error) {
    console.warn('Clipboard API is unavailable; trying the browser fallback.', error)
  }

  const field = document.createElement('textarea')
  field.value = text
  field.setAttribute('readonly', '')
  field.style.position = 'fixed'
  field.style.opacity = '0'
  document.body.appendChild(field)
  field.select()
  let copied = false
  try {
    copied = typeof document.execCommand === 'function' && document.execCommand('copy')
  } catch (error) {
    console.warn('The browser clipboard fallback failed.', error)
  } finally {
    field.remove()
  }
  return copied
}

export function ProfileScreen({
  name,
  title,
  avatarUrl,
  username,
  telegramUserId,
  balanceUsd,
  walletAddress,
  email,
  soundEnabled,
  modal,
  onBack,
  onToggleSound,
  onOpenModal,
  onCloseModal,
  onBindEmail,
  onToast,
}: ProfileScreenProps) {
  const [tonConnectUI] = useTonConnectUI()
  const wallet = useTonWallet()
  const [emailDraft, setEmailDraft] = useState('')
  const [emailError, setEmailError] = useState('')
  const initials = name.trim().slice(0, 1).toLocaleUpperCase('ru-RU') || 'Х'
  const referralCode = `ref_${telegramUserId ?? 0}`
  const botUsername = import.meta.env.VITE_TELEGRAM_BOT_USERNAME?.replace(/^@/, '').trim()
  const fallbackUrl = new URL('/', window.location.origin)
  fallbackUrl.searchParams.set('start', referralCode)
  const referralUrl = botUsername
    ? `https://t.me/${botUsername}?start=${referralCode}`
    : fallbackUrl.toString()
  const activeSection = profileInfoSections.find((section) => section.key === modal)

  const closeModal = () => {
    setEmailDraft('')
    setEmailError('')
    onCloseModal()
  }

  const copyReferralLink = async () => {
    const copied = await copyTextToClipboard(referralUrl)
    onToast(copied ? 'Реферальная ссылка скопирована' : `Ссылка: ${referralUrl}`)
  }

  const handleEmailSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const normalizedEmail = emailDraft.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setEmailError('Введи корректный адрес электронной почты.')
      return
    }

    onBindEmail(normalizedEmail)
    setEmailDraft('')
    setEmailError('')
  }

  return (
    <section className="space-y-3 pb-3">
      <header className="flex items-center justify-between gap-2">
        <button
          className="flex h-9 shrink-0 items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 text-[10px] font-bold text-slate-200 transition hover:bg-white/[0.08]"
          onClick={onBack}
          type="button"
        >
          <Icon name="back" className="size-4" />
          Назад
        </button>
        <h1 className="font-display text-sm font-extrabold tracking-[0.16em] text-white">ПРОФИЛЬ</h1>
        <div className="shrink-0 rounded-xl border border-emerald-300/20 bg-emerald-400/10 px-2.5 py-2 text-[10px] font-extrabold text-emerald-200">
          ${balanceUsd.toFixed(2)} <span className="text-emerald-100">+</span>
        </div>
      </header>

      <div className="flex items-center gap-3 rounded-2xl border border-amber-200/15 bg-gradient-to-r from-[#2b2138] to-[#1d1927] p-3">
        <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-amber-300/75 bg-violet-400/15 font-display text-lg font-extrabold text-amber-100">
          {avatarUrl ? <img alt="" className="size-full object-cover" src={avatarUrl} /> : initials}
        </div>
        <div className="min-w-0">
          <h2 className="truncate font-display text-sm font-extrabold text-white">{name}</h2>
          <p className="mt-1 truncate text-[9px] text-amber-200/75">{title}</p>
        </div>
        <span className="ml-auto shrink-0 rounded-full border border-amber-200/15 bg-amber-200/[0.06] px-2 py-1 text-[7px] font-bold uppercase tracking-wider text-amber-100/80">
          Герой
        </span>
      </div>

      <section className="rounded-2xl border border-violet-300/15 bg-gradient-to-br from-[#322346] to-[#21192f] p-3">
        <h2 className="mb-2 text-[9px] font-extrabold tracking-[0.15em] text-violet-100/70">ПРИГЛАШЕНИЕ ДРУЗЕЙ</h2>
        <div className="flex gap-2">
          <button
            className="flex h-10 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-500 px-2 text-[10px] font-extrabold tracking-wide text-white shadow-lg shadow-violet-900/20 transition hover:brightness-110 active:scale-[0.99]"
            onClick={() => void copyReferralLink()}
            type="button"
          >
            <Icon name="telegram" className="size-4" />
            ПОЗВАТЬ ДРУЗЕЙ
          </button>
          <button
            aria-label="Скопировать реферальную ссылку"
            className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-violet-200/20 bg-violet-200/[0.08] text-violet-100 transition hover:bg-violet-200/[0.16]"
            onClick={() => void copyReferralLink()}
            type="button"
          >
            <Icon name="copy" className="size-4" />
          </button>
        </div>
        <p className="mt-2 truncate text-[8px] text-violet-100/55">Твой код приглашения: {referralCode}</p>
      </section>

      <section className="space-y-2">
        <h2 className="px-1 text-[9px] font-extrabold tracking-[0.16em] text-slate-400">СПОСОБЫ ВХОДА</h2>
        <div className="flex items-center gap-2.5 rounded-2xl border border-white/[0.07] bg-[#1b1724] p-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-sky-300/10 text-sky-200">
            <Icon name="telegram" className="size-[18px]" />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="text-[9px] font-extrabold tracking-wide text-white">TELEGRAM</h3>
            <p className="mt-1 truncate text-[9px] text-slate-400">{username ? `@${username.replace(/^@/, '')}` : '@haron'}</p>
          </div>
          <span className="rounded-lg border border-emerald-300/15 bg-emerald-300/[0.07] px-2 py-1 text-[7px] font-bold text-emerald-200">
            ПОДКЛЮЧЁН
          </span>
        </div>

        <div className="flex items-center gap-2.5 rounded-2xl border border-white/[0.07] bg-[#1b1724] p-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-violet-300/10 text-violet-100">
            <Icon name="mail" className="size-[18px]" />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="text-[9px] font-extrabold tracking-wide text-white">EMAIL</h3>
            <p className="mt-1 truncate text-[9px] text-slate-400">{email || 'Не привязан'}</p>
          </div>
          <button
            className="shrink-0 rounded-lg border border-violet-200/15 bg-violet-300/[0.08] px-2 py-1.5 text-[7px] font-extrabold tracking-wide text-violet-100 transition hover:bg-violet-300/[0.15]"
            onClick={() => onOpenModal('email')}
            type="button"
          >
            {email ? 'ИЗМЕНИТЬ' : 'ПРИВЯЗАТЬ'}
          </button>
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="px-1 text-[9px] font-extrabold tracking-[0.16em] text-slate-400">НАСТРОЙКИ</h2>
        <button
          aria-checked={soundEnabled}
          className="flex w-full items-center gap-2.5 rounded-2xl border border-white/[0.07] bg-[#1b1724] p-3 text-left"
          onClick={onToggleSound}
          role="switch"
          type="button"
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-amber-200/[0.08] text-amber-100">
            <Icon name="volume" className="size-4" />
          </span>
          <span className="flex-1 text-[10px] font-semibold text-slate-200">Звук</span>
          <span className={`relative h-5 w-9 rounded-full transition-colors ${soundEnabled ? 'bg-emerald-400/70' : 'bg-slate-600/70'}`}>
            <span className={`absolute top-0.5 size-4 rounded-full bg-white shadow transition-transform ${soundEnabled ? 'translate-x-4' : 'translate-x-0.5'}`} />
          </span>
        </button>

        <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#1b1724]">
          {profileInfoSections.map((item, index) => (
            <button
              key={item.key}
              className={`flex w-full items-center gap-2.5 px-3 py-2.5 text-left transition hover:bg-white/[0.035] ${index ? 'border-t border-white/[0.06]' : ''}`}
              onClick={() => onOpenModal(item.key)}
              type="button"
            >
              <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-violet-300/[0.08] text-violet-200/80">
                <Icon name="sparkle" className="size-3.5" />
              </span>
              <span className="flex-1 text-[9px] font-semibold text-slate-200">{item.title}</span>
              <Icon name="chevron" className="size-3.5 text-slate-500" />
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-white/[0.07] bg-[#1b1724] p-3">
        <div className="flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-xl bg-sky-300/[0.08] text-sky-100">
            <Icon name="wallet" className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-[9px] font-extrabold tracking-wide text-white">КОШЕЛЁК TON</h2>
            <p className="mt-1 truncate text-[8px] text-slate-400">
              {wallet
                ? `${wallet.account.address.slice(0, 6)}…${wallet.account.address.slice(-4)}`
                : walletAddress
                  ? `Сохранён: ${walletAddress.slice(0, 6)}…${walletAddress.slice(-4)}`
                  : 'Кошелёк не подключён'}
            </p>
          </div>
        </div>
        <button
          className={`mt-3 h-9 w-full rounded-xl border text-[9px] font-extrabold tracking-wide transition ${
            wallet
              ? 'border-rose-300/20 bg-rose-400/[0.07] text-rose-200 hover:bg-rose-400/[0.12]'
              : 'border-violet-200/20 bg-violet-300/[0.08] text-violet-100 hover:bg-violet-300/[0.14]'
          }`}
          onClick={() => void (wallet ? tonConnectUI.disconnect() : tonConnectUI.openModal())}
          type="button"
        >
          {wallet ? 'ОТКЛЮЧИТЬ КОШЕЛЁК' : 'ПОДКЛЮЧИТЬ КОШЕЛЁК'}
        </button>
      </section>

      {modal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 px-4 py-8 backdrop-blur-sm">
          <section
            aria-labelledby="profile-modal-title"
            aria-modal="true"
            className="w-full max-w-sm rounded-2xl border border-violet-200/20 bg-[#211b2c] p-4 shadow-2xl shadow-black/50"
            role="dialog"
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="font-display text-sm font-extrabold text-white" id="profile-modal-title">
                {modal === 'email' ? 'Привязать email' : activeSection?.title}
              </h2>
              <button
                aria-label="Закрыть"
                className="flex size-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-slate-300"
                onClick={closeModal}
                type="button"
              >
                <Icon name="close" className="size-4" />
              </button>
            </div>

            {modal === 'email' ? (
              <form className="space-y-3" noValidate onSubmit={handleEmailSubmit}>
                <p className="text-[10px] leading-5 text-slate-400">
                  Укажи email, чтобы добавить ещё один способ входа в аккаунт.
                </p>
                <label className="block text-[9px] font-bold text-slate-300" htmlFor="profile-email">
                  Электронная почта
                </label>
                <input
                  autoComplete="email"
                  className="h-10 w-full rounded-xl border border-white/10 bg-[#15121c] px-3 text-xs text-white outline-none placeholder:text-slate-600 focus:border-violet-300/50"
                  id="profile-email"
                  onChange={(event) => {
                    setEmailDraft(event.target.value)
                    setEmailError('')
                  }}
                  placeholder="name@example.com"
                  type="email"
                  value={emailDraft}
                />
                {emailError && <p className="text-[9px] text-rose-300" role="alert">{emailError}</p>}
                <button
                  className="h-10 w-full rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-500 text-[10px] font-extrabold text-white"
                  type="submit"
                >
                  ПРИВЯЗАТЬ EMAIL
                </button>
              </form>
            ) : (
              <>
                <p className="text-[10px] leading-5 text-slate-300">{activeSection?.body}</p>
                <button
                  className="mt-4 h-10 w-full rounded-xl border border-violet-200/15 bg-violet-300/[0.08] text-[10px] font-extrabold text-violet-100"
                  onClick={closeModal}
                  type="button"
                >
                  ЗАКРЫТЬ
                </button>
              </>
            )}
          </section>
        </div>
      )}
    </section>
  )
}
