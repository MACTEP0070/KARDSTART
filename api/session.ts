interface VercelRequest {
  method?: string
  headers: Record<string, string | string[] | undefined>
  body?: unknown
}

interface VercelResponse {
  setHeader(name: string, value: string): void
  status(code: number): VercelResponse
  json(body: unknown): void
  end(): void
}

interface TelegramUser {
  id: number
  username?: string
  first_name?: string
}

interface VerifiedTelegramData {
  user: TelegramUser
  authDate: number
}

interface ApiBody {
  initData?: unknown
  action?: unknown
  day?: unknown
  walletAddress?: unknown
  soundEnabled?: unknown
  amount?: unknown
  lotId?: unknown
  bidAmount?: unknown
  caseId?: unknown
}

const encoder = new TextEncoder()
const maxAuthAgeSeconds = 86_400
const futureClockSkewSeconds = 60

function getEnvironment() {
  return (globalThis as typeof globalThis & {
    process?: { env?: Record<string, string | undefined> }
  }).process?.env ?? {}
}

function sendJson(response: VercelResponse, status: number, body: unknown) {
  response.setHeader('Cache-Control', 'no-store')
  response.setHeader('Content-Type', 'application/json; charset=utf-8')
  response.status(status).json(body)
}

function parseBody(body: unknown): ApiBody | null {
  if (typeof body === 'string') {
    try {
      const parsed: unknown = JSON.parse(body)
      return typeof parsed === 'object' && parsed !== null ? parsed as ApiBody : null
    } catch {
      return null
    }
  }
  return typeof body === 'object' && body !== null ? body as ApiBody : null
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

async function validateInitData(initData: string, botToken: string): Promise<VerifiedTelegramData | null> {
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
    ? Math.min(configuredMaxAge, 7 * 86_400)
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

function getSupabaseConfig() {
  const env = getEnvironment()
  const url = env.SUPABASE_URL?.trim().replace(/\/+$/, '')
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  return url && serviceRoleKey ? { url, serviceRoleKey } : null
}

async function supabaseFetch(path: string, init?: RequestInit) {
  const config = getSupabaseConfig()
  if (!config) throw new Error('Supabase server credentials are not configured.')

  const response = await fetch(`${config.url}/rest/v1/${path}`, {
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
    console.error('Supabase request failed.', response.status, text.slice(0, 500))
    throw new Error('Supabase request failed.')
  }
  return text ? JSON.parse(text) as unknown : null
}

async function invokeRpc(name: string, args: Record<string, unknown>) {
  return supabaseFetch(`rpc/${name}`, {
    method: 'POST',
    body: JSON.stringify(args),
  })
}

async function getPlayerProfile(telegram: VerifiedTelegramData) {
  const user = telegram.user
  await supabaseFetch('players?on_conflict=tg_id', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({
      tg_id: user.id,
      ...(user.username ? { username: user.username } : {}),
      updated_at: new Date().toISOString(),
    }),
  })

  const profiles = await supabaseFetch(
    `players?select=tg_id,username,title,wallet_address,balance_usd,unopened_chests,pass_level,album_owned,album_total,login_day,claimed_days,chest_next_at,forge_free_slots,sound_enabled,updated_at&tg_id=eq.${user.id}&limit=1`,
  )
  if (!Array.isArray(profiles) || !profiles[0]) throw new Error('Player profile was not returned.')

  const cards = await supabaseFetch(
    `player_cards?select=id,name,rank,rarity,power,in_squad,created_at&tg_id=eq.${user.id}&order=created_at.desc`,
  )
  await supabaseFetch('player_case_counts?on_conflict=tg_id,case_id', {
    method: 'POST',
    headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
    body: JSON.stringify([
      { tg_id: user.id, case_id: 'rare', quantity: 10 },
      { tg_id: user.id, case_id: 'epic', quantity: 5 },
      { tg_id: user.id, case_id: 'legendary', quantity: 2 },
    ]),
  })
  const caseCounts = await supabaseFetch(`player_case_counts?select=case_id,quantity&tg_id=eq.${user.id}`)
  const auctionParams = new URLSearchParams({
    select: 'id,seller_tg_id,card_id,start_price,current_bid,buyout_price,highest_bidder_tg_id,ends_at,player_cards(name,rank,rarity,power)',
    status: 'eq.active',
    ends_at: `gt.${new Date().toISOString()}`,
    order: 'ends_at.asc',
  })
  const auctionLots = await supabaseFetch(`auction_lots?${auctionParams.toString()}`)
  return {
    profile: profiles[0],
    cards: Array.isArray(cards) ? cards : [],
    caseCounts: Array.isArray(caseCounts) ? caseCounts : [],
    auctionLots: Array.isArray(auctionLots) ? auctionLots : [],
  }
}

export default async function handler(request: VercelRequest, response: VercelResponse) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST')
    sendJson(response, 405, { error: 'Method not allowed.' })
    return
  }

  const env = getEnvironment()
  const botToken = env.TELEGRAM_BOT_TOKEN?.trim()
  if (!botToken || !getSupabaseConfig()) {
    sendJson(response, 503, { error: 'Telegram and Supabase server environment is not configured.', code: 'CONFIG_MISSING' })
    return
  }

  const body = parseBody(request.body)
  if (!body || typeof body.initData !== 'string' || body.initData.length > 16_384) {
    sendJson(response, 400, { error: 'A valid Telegram initData payload is required.' })
    return
  }

  let telegram: VerifiedTelegramData | null
  try {
    telegram = await validateInitData(body.initData, botToken)
  } catch (error) {
    console.error('Telegram initData validation failed.', error)
    sendJson(response, 500, { error: 'Could not validate Telegram session.' })
    return
  }
  if (!telegram) {
    sendJson(response, 401, { error: 'Telegram session is invalid or expired.' })
    return
  }

  const tgId = telegram.user.id
  const action = typeof body.action === 'string' ? body.action : 'session'
  try {
    if (action === 'session') {
      const session = await getPlayerProfile(telegram)
      sendJson(response, 200, session)
      return
    }

    if (action === 'claim_login_reward') {
      if (!Number.isSafeInteger(body.day)) {
        sendJson(response, 400, { error: 'A valid login day is required.' })
        return
      }
      const result = await invokeRpc('claim_login_reward', { p_tg_id: tgId, p_day: body.day })
      if (!result || typeof result !== 'object' || !('success' in result) || result.success !== true) {
        sendJson(response, 409, { error: 'This login reward is not available.' })
        return
      }
      sendJson(response, 200, result)
      return
    }

    if (action === 'save_wallet') {
      if (
        typeof body.walletAddress !== 'string'
        || body.walletAddress.length < 10
        || body.walletAddress.length > 128
        || /\s/.test(body.walletAddress)
      ) {
        sendJson(response, 400, { error: 'A valid TON wallet address is required.' })
        return
      }
      await supabaseFetch(`players?tg_id=eq.${tgId}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ wallet_address: body.walletAddress, updated_at: new Date().toISOString() }),
      })
      sendJson(response, 200, { walletAddress: body.walletAddress })
      return
    }

    if (action === 'save_sound') {
      if (typeof body.soundEnabled !== 'boolean') {
        sendJson(response, 400, { error: 'A boolean sound preference is required.' })
        return
      }
      await supabaseFetch(`players?tg_id=eq.${tgId}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ sound_enabled: body.soundEnabled, updated_at: new Date().toISOString() }),
      })
      sendJson(response, 200, { soundEnabled: body.soundEnabled })
      return
    }

    if (action === 'spend_balance') {
      const amount = Number(body.amount)
      if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000) {
        sendJson(response, 400, { error: 'A valid amount is required.' })
        return
      }
      const result = await invokeRpc('spend_player_balance', { p_tg_id: tgId, p_amount: amount })
      sendJson(response, 200, { balanceUsd: Number(result) })
      return
    }

    if (action === 'open_cases') {
      if (
        !['free', 'rare', 'epic', 'legendary'].includes(String(body.caseId))
        || ![1, 5].includes(Number(body.amount))
      ) {
        sendJson(response, 400, { error: 'Invalid case selection.' })
        return
      }
      const result = await invokeRpc('open_player_cases', {
        p_tg_id: tgId,
        p_case_id: body.caseId,
        p_amount: Number(body.amount),
      })
      sendJson(response, 200, result)
      return
    }

    if (action === 'place_bid') {
      if (typeof body.lotId !== 'string' || !/^[\da-f-]{36}$/i.test(body.lotId)) {
        sendJson(response, 400, { error: 'A valid auction lot id is required.' })
        return
      }
      const bidAmount = Number(body.bidAmount)
      if (!Number.isFinite(bidAmount) || bidAmount <= 0 || bidAmount > 1_000_000) {
        sendJson(response, 400, { error: 'A valid bid amount is required.' })
        return
      }
      const result = await invokeRpc('place_auction_bid', {
        p_tg_id: tgId,
        p_lot_id: body.lotId,
        p_bid_amount: bidAmount,
      })
      sendJson(response, 200, result)
      return
    }

    if (action === 'raid_hit') {
      const result = await invokeRpc('record_raid_hit', { p_tg_id: tgId })
      sendJson(response, 200, result)
      return
    }

    sendJson(response, 400, { error: 'Unsupported action.' })
  } catch (error) {
    console.error(`Game API action "${action}" failed.`, error)
    sendJson(response, 502, { error: 'Could not complete the game action.' })
  }
}
