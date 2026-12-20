import { getEnvironment, validateInitData } from './telegram'
import type { VerifiedTelegramData } from './telegram'

export interface VercelRequest {
  method?: string
  headers: Record<string, string | string[] | undefined>
  body?: unknown
}

export interface VercelResponse {
  setHeader(name: string, value: string): void
  status(code: number): VercelResponse
  json(body: unknown): void
  end(): void
}

export interface TonTransaction {
  hash: string
  destination: string
  valueNano: string
  comment: string
  bounced: boolean
  aborted: boolean
}

type TonConfig = NonNullable<ReturnType<typeof getTonConfig>>
type AuthResult = { error: string; status: number } | { config: TonConfig; telegram: VerifiedTelegramData }

export function sendJson(response: VercelResponse, status: number, body: unknown) {
  response.setHeader('Cache-Control', 'no-store')
  response.setHeader('Content-Type', 'application/json; charset=utf-8')
  response.status(status).json(body)
}

export function parseBody(body: unknown): Record<string, unknown> | null {
  if (typeof body === 'string') {
    try {
      const parsed: unknown = JSON.parse(body)
      return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
        ? parsed as Record<string, unknown>
        : null
    } catch {
      return null
    }
  }
  return typeof body === 'object' && body !== null && !Array.isArray(body)
    ? body as Record<string, unknown>
    : null
}

export function getTonConfig() {
  const env = getEnvironment()
  const treasuryAddress = env.TREASURY_TON_ADDRESS?.trim()
  const supabaseUrl = env.SUPABASE_URL?.trim().replace(/\/+$/, '')
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  const botToken = env.TELEGRAM_BOT_TOKEN?.trim()
  if (
    !treasuryAddress
    || !/^[A-Za-z\d_-]{48}$/.test(treasuryAddress)
    || !supabaseUrl
    || !serviceRoleKey
    || !botToken
  ) return null
  if (!normalizeTonAddress(treasuryAddress)) return null
  return { treasuryAddress, supabaseUrl, serviceRoleKey, botToken }
}

export async function authenticate(body: Record<string, unknown>): Promise<AuthResult> {
  const config = getTonConfig()
  if (!config) return { error: 'TON, Telegram and Supabase server environment is not configured.', status: 503 } as const
  if (typeof body.initData !== 'string' || body.initData.length > 16_384) {
    return { error: 'A valid Telegram initData payload is required.', status: 422 } as const
  }
  const telegram = await validateInitData(body.initData, config.botToken)
  if (!telegram) return { error: 'Telegram session is invalid or expired.', status: 401 } as const
  return { config, telegram } as const
}

export async function supabaseFetch<T = unknown>(
  config: TonConfig,
  path: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(`${config.supabaseUrl}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: config.serviceRoleKey,
      Authorization: `Bearer ${config.serviceRoleKey}`,
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  })
  const text = await response.text()
  if (!response.ok) {
    console.error('TON deposit database request failed.', response.status)
    throw new Error('TON deposit database request failed.')
  }
  return (text ? JSON.parse(text) : null) as T
}

export async function consumeRateLimit(config: TonConfig, tgId: number) {
  return supabaseFetch<{ allowed: boolean; retry_after: number }>(config, 'rpc/consume_api_rate_limit', {
    method: 'POST',
    body: JSON.stringify({
      p_scope: 'ton_verify',
      p_request_key: String(tgId),
      p_limit: 30,
      p_window_seconds: 60,
    }),
  })
}

function crc16(bytes: Uint8Array) {
  let crc = 0
  for (const byte of bytes) {
    crc ^= byte << 8
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc & 0x8000) !== 0 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff
    }
  }
  return crc
}

function decodeBase64(value: string) {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/')
  return Uint8Array.from(atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')), (char) => char.charCodeAt(0))
}

export function normalizeTonAddress(address: string) {
  const rawMatch = /^(-?\d+):([a-f\d]{64})$/i.exec(address.trim())
  if (rawMatch) return `${Number(rawMatch[1])}:${rawMatch[2].toLowerCase()}`

  try {
    const bytes = decodeBase64(address.trim())
    if (bytes.length !== 36) return null
    const tag = bytes[0] & 0x7f
    if (tag !== 0x11 && tag !== 0x51) return null
    const expectedCrc = (bytes[34] << 8) | bytes[35]
    if (crc16(bytes.subarray(0, 34)) !== expectedCrc) return null
    const workchain = bytes[1] > 127 ? bytes[1] - 256 : bytes[1]
    const hash = Array.from(bytes.subarray(2, 34), (byte) => byte.toString(16).padStart(2, '0')).join('')
    return `${workchain}:${hash}`
  } catch {
    return null
  }
}

function objectValue(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null ? value as Record<string, unknown> : null
}

function textValue(value: unknown) {
  return typeof value === 'string' ? value : null
}

function extractComment(message: Record<string, unknown>) {
  const decoded = objectValue(message.decoded_body)
  const content = objectValue(message.message_content)
  return textValue(decoded?.text)
    ?? textValue(decoded?.comment)
    ?? textValue(message.comment)
    ?? textValue(content?.text)
    ?? ''
}

function tonApiTransaction(value: unknown): TonTransaction | null {
  const transaction = objectValue(value)
  const message = objectValue(transaction?.in_msg)
  if (!transaction || !message) return null
  const destination = textValue(message.destination) ?? ''
  const amount = message.value
  const hash = textValue(transaction.hash) ?? textValue(transaction.transaction_id)
  if (!destination || typeof amount !== 'string' && typeof amount !== 'number' || !hash) return null
  return {
    hash,
    destination,
    valueNano: String(amount),
    comment: extractComment(message),
    bounced: message.bounced === true,
    aborted: transaction.aborted === true,
  }
}

function tonCenterTransaction(value: unknown): TonTransaction | null {
  const transaction = objectValue(value)
  const message = objectValue(transaction?.in_msg)
  if (!transaction || !message) return null
  const destination = textValue(message.destination) ?? ''
  const amount = message.value
  const hash = textValue(transaction.hash) ?? textValue(transaction.transaction_id)
  if (!destination || typeof amount !== 'string' && typeof amount !== 'number' || !hash) return null
  return {
    hash,
    destination,
    valueNano: String(amount),
    comment: extractComment(message),
    bounced: message.bounced === true,
    aborted: transaction.aborted === true,
  }
}

async function fetchTransactions(url: string, headers: HeadersInit) {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(8_000) })
  if (!response.ok) throw new Error('TON transaction lookup failed.')
  const result: unknown = await response.json()
  const body = objectValue(result)
  const transactions = body?.transactions
  if (!Array.isArray(transactions)) throw new Error('TON transaction lookup returned an invalid response.')
  return transactions
}

export async function findTonTransaction(treasuryAddress: string, payloadRef: string): Promise<TonTransaction | null> {
  const env = getEnvironment()
  const tonApiHeaders: Record<string, string> = {}
  if (env.TONAPI_TOKEN?.trim()) tonApiHeaders.Authorization = `Bearer ${env.TONAPI_TOKEN.trim()}`

  try {
    const rows = await fetchTransactions(
      `https://tonapi.io/v2/blockchain/accounts/${encodeURIComponent(treasuryAddress)}/transactions?limit=100`,
      tonApiHeaders,
    )
    const match = rows.map(tonApiTransaction).find((transaction) => transaction?.comment === payloadRef)
    if (match) return match
  } catch {
    console.warn('Primary TON transaction lookup failed; trying the fallback provider.')
  }

  const tonCenterHeaders: Record<string, string> = {}
  if (env.TONCENTER_API_KEY?.trim()) tonCenterHeaders['X-API-Key'] = env.TONCENTER_API_KEY.trim()
  const rows = await fetchTransactions(
    `https://toncenter.com/api/v3/transactions?account=${encodeURIComponent(treasuryAddress)}&limit=100&sort=desc`,
    tonCenterHeaders,
  )
  return rows.map(tonCenterTransaction).find((transaction) => transaction?.comment === payloadRef) ?? null
}

export async function getTonUsdPrice() {
  const env = getEnvironment()
  const providers = [
    async () => {
      const response = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=the-open-network&vs_currencies=usd', {
        signal: AbortSignal.timeout(8_000),
      })
      if (!response.ok) throw new Error('TON/USD quote is unavailable.')
      const result: unknown = await response.json()
      const price = objectValue(objectValue(result)?.['the-open-network'])?.usd
      if (typeof price !== 'number') throw new Error('TON/USD quote is invalid.')
      return price
    },
    async () => {
      const response = await fetch('https://api.binance.com/api/v3/ticker/price?symbol=TONUSDT', {
        signal: AbortSignal.timeout(8_000),
      })
      if (!response.ok) throw new Error('TON/USD quote is unavailable.')
      const result: unknown = await response.json()
      const price = Number(objectValue(result)?.price)
      if (!Number.isFinite(price)) throw new Error('TON/USD quote is invalid.')
      return price
    },
  ]

  for (const provider of providers) {
    try {
      const price = await provider()
      if (price > 0 && price < 1_000_000) return price
    } catch {
      continue
    }
  }

  const configuredPrice = Number(env.TON_USD_PRICE)
  if (Number.isFinite(configuredPrice) && configuredPrice > 0 && configuredPrice < 1_000_000) {
    return configuredPrice
  }
  throw new Error('TON/USD quote providers and TON_USD_PRICE fallback are unavailable.')
}
