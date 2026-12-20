interface TelegramUser {
  id: number
  username?: string
  first_name?: string
}

export interface VerifiedTelegramData {
  user: TelegramUser
  authDate: number
}

const encoder = new TextEncoder()
const maxAuthAgeSeconds = 900
const futureClockSkewSeconds = 60

export function getEnvironment() {
  return (globalThis as typeof globalThis & {
    process?: { env?: Record<string, string | undefined> }
  }).process?.env ?? {}
}

function toHex(bytes: Uint8Array) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

function constantTimeEqual(left: string, right: string) {
  if (left.length !== right.length) return false
  let mismatch = 0
  for (let index = 0; index < left.length; index += 1) {
    mismatch |= left.charCodeAt(index) ^ right.charCodeAt(index)
  }
  return mismatch === 0
}

export async function validateInitData(initData: string, botToken: string): Promise<VerifiedTelegramData | null> {
  const params = new URLSearchParams(initData)
  const entries = [...params.entries()]
  if (entries.length === 0 || new Set(entries.map(([key]) => key)).size !== entries.length) return null

  const receivedHash = params.get('hash')
  const authDateValue = params.get('auth_date')
  const userValue = params.get('user')
  if (!receivedHash || !/^[a-f\d]{64}$/i.test(receivedHash) || !authDateValue || !userValue) return null

  const authDate = Number(authDateValue)
  if (!Number.isSafeInteger(authDate)) return null
  const nowSeconds = Math.floor(Date.now() / 1_000)
  const configuredMaxAge = Number(getEnvironment().TELEGRAM_INIT_DATA_MAX_AGE_SECONDS)
  const maxAge = Number.isFinite(configuredMaxAge) && configuredMaxAge > 0
    ? Math.min(configuredMaxAge, maxAuthAgeSeconds)
    : maxAuthAgeSeconds
  if (nowSeconds - authDate > maxAge || authDate - nowSeconds > futureClockSkewSeconds) return null

  const dataCheckString = entries
    .filter(([key]) => key !== 'hash')
    .map(([key, value]) => `${key}=${value}`)
    .sort()
    .join('\n')

  const secretKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode('WebAppData'),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const secret = await crypto.subtle.sign('HMAC', secretKey, encoder.encode(botToken))
  const dataKey = await crypto.subtle.importKey(
    'raw',
    secret,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const expectedHash = toHex(new Uint8Array(await crypto.subtle.sign('HMAC', dataKey, encoder.encode(dataCheckString))))
  if (!constantTimeEqual(expectedHash, receivedHash.toLowerCase())) return null

  try {
    const user: unknown = JSON.parse(userValue)
    if (
      typeof user !== 'object'
      || user === null
      || !('id' in user)
      || typeof user.id !== 'number'
      || !Number.isSafeInteger(user.id)
      || user.id <= 0
    ) {
      return null
    }
    return { user: user as TelegramUser, authDate }
  } catch {
    return null
  }
}
