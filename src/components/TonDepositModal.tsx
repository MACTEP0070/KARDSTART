import { useState } from 'react'
import { useTonConnectUI, useTonWallet } from '@tonconnect/ui-react'
import { createTonDepositIntent, verifyTonDeposit } from '../services/gameApi'
import { encodeTonComment } from '../services/tonPayload'
import { Icon } from './Icons'

interface TonDepositModalProps {
  initData: string
  onClose: () => void
  onBalanceUpdate: (balance: number) => void
}

type DepositStatus = 'idle' | 'sending' | 'checking' | 'pending' | 'credited' | 'error'

export function TonDepositModal({ initData, onClose, onBalanceUpdate }: TonDepositModalProps) {
  const [tonConnectUI] = useTonConnectUI()
  const wallet = useTonWallet()
  const [currency, setCurrency] = useState<'usd' | 'ton'>('usd')
  const [amount, setAmount] = useState('5')
  const [status, setStatus] = useState<DepositStatus>('idle')
  const [error, setError] = useState('')
  const [payloadRef, setPayloadRef] = useState('')
  const [creditedUsd, setCreditedUsd] = useState<number | null>(null)
  const [quote, setQuote] = useState<{ amountTon: string; estimatedUsd: number } | null>(null)

  const pollVerification = async (reference: string) => {
    setStatus('checking')
    setError('')
    for (let attempt = 0; attempt < 20; attempt += 1) {
      try {
        const result = await verifyTonDeposit(initData, reference)
        if (result.status === 'credited' && typeof result.balanceUsd === 'number') {
          onBalanceUpdate(result.balanceUsd)
          setCreditedUsd(result.creditedUsd ?? null)
          setStatus('credited')
          return
        }
      } catch (requestError) {
        const statusCode = requestError instanceof Error && 'status' in requestError
          ? Number(requestError.status)
          : 0
        if (statusCode === 429) {
          const retryAfter = requestError instanceof Error && 'retryAfter' in requestError
            ? Number(requestError.retryAfter)
            : 0
          setError(retryAfter > 0
            ? `Слишком частые проверки. Повтори через ${retryAfter} сек.`
            : 'Слишком частые проверки. Повтори позже.')
          setStatus('pending')
          return
        }
        if (statusCode >= 400 && statusCode < 500 && statusCode !== 429) throw requestError
      }
      if (attempt < 19) await new Promise((resolve) => window.setTimeout(resolve, 3_000))
    }
    setStatus('pending')
  }

  const sendDeposit = async () => {
    const parsedAmount = Number(amount)
    if (!initData) {
      setError('Пополнение доступно только внутри Telegram Mini App.')
      setStatus('error')
      return
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Введи корректную сумму пополнения.')
      setStatus('error')
      return
    }
    if (!wallet) {
      await tonConnectUI.openModal()
      return
    }

    setStatus('sending')
    setError('')
    try {
      const intent = await createTonDepositIntent(initData, currency, parsedAmount)
      setPayloadRef(intent.payloadRef)
      setQuote({ amountTon: intent.amountTon, estimatedUsd: intent.estimatedUsd })
      await tonConnectUI.sendTransaction({
        validUntil: Math.floor(Date.now() / 1_000) + 600,
        messages: [{
          address: intent.treasuryAddress,
          amount: intent.amountNano,
          payload: encodeTonComment(intent.comment),
        }],
      })
      await pollVerification(intent.payloadRef)
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Не удалось отправить транзакцию.')
      setStatus('error')
    }
  }

  const retryVerification = () => {
    if (payloadRef) void pollVerification(payloadRef)
  }

  const busy = status === 'sending' || status === 'checking'
  const amountLabel = currency === 'usd' ? 'Сумма в USD' : 'Сумма в TON'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 py-8 backdrop-blur-sm">
      <section
        aria-labelledby="ton-deposit-title"
        aria-modal="true"
        className="w-full max-w-sm rounded-2xl border border-emerald-200/20 bg-[#211b2c] p-4 shadow-2xl shadow-black/50"
        role="dialog"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-sm font-extrabold text-white" id="ton-deposit-title">Пополнение баланса</h2>
            <p className="mt-1 text-[9px] text-slate-400">Платёж в сети TON</p>
          </div>
          <button
            aria-label="Закрыть"
            className="flex size-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-slate-300"
            disabled={busy}
            onClick={onClose}
            type="button"
          >
            <Icon name="close" className="size-4" />
          </button>
        </div>

        <div className="mb-3 grid grid-cols-2 gap-2 rounded-xl bg-black/20 p-1">
          {(['usd', 'ton'] as const).map((option) => (
            <button
              aria-pressed={currency === option}
              className={`h-9 rounded-lg text-[10px] font-extrabold transition ${
                currency === option ? 'bg-violet-400/20 text-violet-100' : 'text-slate-400'
              }`}
              disabled={busy || status === 'credited'}
              key={option}
              onClick={() => setCurrency(option)}
              type="button"
            >
              {option === 'usd' ? 'USD' : 'TON'}
            </button>
          ))}
        </div>

        <label className="mb-1.5 block text-[9px] font-bold text-slate-300" htmlFor="ton-deposit-amount">
          {amountLabel}
        </label>
        <input
          className="h-11 w-full rounded-xl border border-white/10 bg-[#15121c] px-3 text-sm font-bold text-white outline-none focus:border-emerald-300/50 disabled:opacity-60"
          disabled={busy || status === 'credited'}
          id="ton-deposit-amount"
          inputMode="decimal"
          min={currency === 'usd' ? 1 : 0.01}
          max={currency === 'usd' ? 500 : 1000}
          onChange={(event) => {
            setAmount(event.target.value)
            setStatus('idle')
            setError('')
          setQuote(null)
          }}
          step={currency === 'usd' ? 0.01 : 0.001}
          type="number"
          value={amount}
        />
        <div className="mt-2 flex gap-1.5">
          {(currency === 'usd' ? ['5', '10', '25', '50'] : ['0.25', '0.5', '1', '5']).map((preset) => (
            <button
              aria-pressed={amount === preset}
              className={`h-7 flex-1 rounded-lg border text-[9px] font-bold transition ${
                amount === preset
                  ? 'border-violet-200/30 bg-violet-300/[0.12] text-violet-100'
                  : 'border-white/[0.07] bg-white/[0.025] text-slate-400'
              }`}
              disabled={busy || status === 'credited'}
              key={preset}
              onClick={() => {
                setAmount(preset)
                setStatus('idle')
                setError('')
                setQuote(null)
              }}
              type="button"
            >
              {currency === 'usd' ? `$${preset}` : `${preset} TON`}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[9px] leading-4 text-slate-400">
          {currency === 'usd' ? 'От $1 до $500. Итоговое зачисление рассчитывается по курсу на момент проверки.' : 'От 0.01 до 1 000 TON. USD-эквивалент рассчитывается на сервере.'}
        </p>
        {quote && (
          <p className="mt-2 rounded-lg border border-violet-200/10 bg-violet-200/[0.04] px-2.5 py-2 text-[9px] text-violet-100/80">
            Перевод: {quote.amountTon} TON · ориентир ${quote.estimatedUsd.toFixed(2)}. Финальная сумма определяется сервером при проверке.
          </p>
        )}

        {status === 'sending' && (
          <p className="mt-3 rounded-xl border border-amber-200/10 bg-amber-200/[0.05] p-2.5 text-[10px] text-amber-100" role="status">
            Подготовка транзакции…
          </p>
        )}
        {status === 'checking' && (
          <p className="mt-3 rounded-xl border border-sky-200/10 bg-sky-200/[0.05] p-2.5 text-[10px] text-sky-100" role="status">
            Проверка транзакции…
          </p>
        )}
        {status === 'pending' && (
          <div className="mt-3 rounded-xl border border-amber-200/10 bg-amber-200/[0.05] p-2.5 text-[10px] text-amber-100" role="status">
            Платёж ещё подтверждается сетью. Баланс обновится автоматически после подтверждения.
          </div>
        )}
        {status === 'credited' && (
          <p className="mt-3 rounded-xl border border-emerald-200/15 bg-emerald-200/[0.05] p-2.5 text-[10px] text-emerald-100" role="status">
            Зачислено {creditedUsd === null ? 'на баланс' : `$${creditedUsd.toFixed(2)}`}. Баланс обновлён.
          </p>
        )}
        {error && <p className="mt-3 text-[10px] leading-4 text-rose-300" role="alert">{error}</p>}

        {status === 'pending' ? (
          <button
            className="mt-4 h-11 w-full rounded-xl bg-gradient-to-r from-sky-500 to-violet-500 text-[10px] font-extrabold tracking-wide text-white transition hover:brightness-110"
            onClick={retryVerification}
            type="button"
          >
            ПРОВЕРИТЬ ЕЩЁ РАЗ
          </button>
        ) : status === 'credited' ? (
          <button
            className="mt-4 h-11 w-full rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-[10px] font-extrabold tracking-wide text-white"
            onClick={onClose}
            type="button"
          >
            ГОТОВО
          </button>
        ) : (
          <button
            className="mt-4 h-11 w-full rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-[10px] font-extrabold tracking-wide text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={busy}
            onClick={() => void sendDeposit()}
            type="button"
          >
            {busy ? 'ОБРАБОТКА…' : wallet ? 'ПОПОЛНИТЬ ЧЕРЕЗ TON' : 'ПОДКЛЮЧИТЬ КОШЕЛЁК'}
          </button>
        )}
      </section>
    </div>
  )
}
