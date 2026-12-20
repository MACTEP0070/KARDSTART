import { getEnvironment, validateInitData } from './_lib/telegram'
import type { VerifiedTelegramData } from './_lib/telegram'
import { normalizeTonAddress } from './_lib/ton'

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

interface ApiBody {
  initData?: unknown
  action?: unknown
  day?: unknown
  walletAddress?: unknown
  soundEnabled?: unknown
  amount?: unknown
  lotId?: unknown
  bidAmount?: unknown
  cardId?: unknown
  startPrice?: unknown
  buyoutPrice?: unknown
  caseId?: unknown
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
    console.error('Supabase request failed.', response.status)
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

function sendRpcFailure(response: VercelResponse, result: unknown) {
  if (typeof result !== 'object' || result === null || !('success' in result) || result.success !== false) return false
  const code = 'code' in result && typeof result.code === 'string' ? result.code : 'ACTION_CONFLICT'
  const details: Record<string, { status: number; message: string }> = {
    INVALID_BID: { status: 422, message: 'Bid must be a positive amount with at most two decimal places.' },
    INVALID_LISTING: { status: 422, message: 'Listing prices must be positive amounts with at most two decimal places.' },
    CARD_NOT_FOUND: { status: 404, message: 'Card was not found.' },
    CARD_NOT_OWNED: { status: 403, message: 'Only the card owner can list it.' },
    CARD_IN_SQUAD: { status: 409, message: 'Remove the card from your squad before listing it.' },
    CARD_ALREADY_LISTED: { status: 409, message: 'This card already has an active auction lot.' },
    LOT_NOT_FOUND: { status: 404, message: 'Auction lot was not found.' },
    PLAYER_NOT_FOUND: { status: 404, message: 'Player account was not found.' },
    NOT_LOT_OWNER: { status: 403, message: 'Only the lot owner can remove it.' },
    LOT_UNAVAILABLE: { status: 409, message: 'Auction lot is no longer available.' },
    LOT_NOT_REMOVABLE: { status: 409, message: 'This lot cannot be removed after bidding or expiry.' },
    LOT_CARD_UNAVAILABLE: { status: 409, message: 'The card is no longer available for this lot.' },
    BID_TOO_LOW: { status: 409, message: 'Bid is below the required minimum.' },
    USE_BUYOUT: { status: 409, message: 'Use the buyout action for this amount.' },
    NO_BUYOUT: { status: 409, message: 'This lot does not have a buyout price.' },
    INSUFFICIENT_BALANCE: { status: 409, message: 'Insufficient balance for this auction action.' },
    WEEKLY_LIMIT: { status: 429, message: 'Weekly raid hit limit reached.' },
    COOLDOWN: { status: 429, message: 'Raid hit cooldown is active.' },
    NO_ACTIVE_BOSS: { status: 404, message: 'There is no active raid boss.' },
  }
  const detail = details[code] ?? { status: 409, message: 'The requested action conflicts with the current state.' }
  if (code === 'COOLDOWN' && 'retry_after' in result && Number.isFinite(Number(result.retry_after))) {
    response.setHeader('Retry-After', String(Math.max(1, Number(result.retry_after))))
  }
  sendJson(response, detail.status, { error: detail.message, code })
  return true
}

async function getPlayerProfile(telegram: VerifiedTelegramData) {
  const user = telegram.user
  await invokeRpc('settle_expired_auction_lots', {})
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
    sendJson(response, 422, { error: 'A valid Telegram initData payload is required.' })
    return
  }

  let telegram: VerifiedTelegramData | null
  try {
    telegram = await validateInitData(body.initData, botToken)
  } catch {
    console.error('Telegram initData validation failed.')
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
        sendJson(response, 422, { error: 'A valid login day is required.' })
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
        || !normalizeTonAddress(body.walletAddress)
      ) {
        sendJson(response, 422, { error: 'A valid TON wallet address is required.' })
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
        sendJson(response, 422, { error: 'A boolean sound preference is required.' })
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
      if (
        !Number.isFinite(amount)
        || amount <= 0
        || amount > 1_000_000
        || Math.round(amount * 100) !== amount * 100
      ) {
        sendJson(response, 422, { error: 'A valid amount is required.' })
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
        sendJson(response, 422, { error: 'Invalid case selection.' })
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
      if (typeof body.lotId !== 'string' || !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(body.lotId)) {
        sendJson(response, 422, { error: 'A valid auction lot id is required.' })
        return
      }
      const bidAmount = Number(body.bidAmount)
      if (
        !Number.isFinite(bidAmount)
        || bidAmount <= 0
        || bidAmount > 1_000_000
        || Math.round(bidAmount * 100) !== bidAmount * 100
      ) {
        sendJson(response, 422, { error: 'Bid must be positive, no more than $1,000,000, and use cents.' })
        return
      }
      const result = await invokeRpc('place_auction_bid', {
        p_tg_id: tgId,
        p_lot_id: body.lotId,
        p_bid_amount: bidAmount,
      })
      if (sendRpcFailure(response, result)) return
      sendJson(response, 200, result)
      return
    }

    if (action === 'create_lot') {
      if (typeof body.cardId !== 'string' || !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(body.cardId)) {
        sendJson(response, 422, { error: 'A valid card id is required.' })
        return
      }
      const startPrice = Number(body.startPrice)
      const buyoutPrice = body.buyoutPrice === null ? null : Number(body.buyoutPrice)
      if (
        !Number.isFinite(startPrice)
        || startPrice <= 0
        || startPrice > 1_000_000
        || Math.round(startPrice * 100) !== startPrice * 100
        || (buyoutPrice !== null && (
          !Number.isFinite(buyoutPrice)
          || buyoutPrice <= startPrice
          || buyoutPrice > 1_000_000
          || Math.round(buyoutPrice * 100) !== buyoutPrice * 100
        ))
      ) {
        sendJson(response, 422, { error: 'Listing prices must be valid amounts with at most two decimal places.' })
        return
      }
      const result = await invokeRpc('create_auction_lot', {
        p_tg_id: tgId,
        p_card_id: body.cardId,
        p_start_price: startPrice,
        p_buyout_price: buyoutPrice,
      })
      if (sendRpcFailure(response, result)) return
      sendJson(response, 200, result)
      return
    }

    if (action === 'buyout_lot' || action === 'remove_lot') {
      if (typeof body.lotId !== 'string' || !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(body.lotId)) {
        sendJson(response, 422, { error: 'A valid auction lot id is required.' })
        return
      }
      const rpcName = action === 'buyout_lot' ? 'buyout_auction_lot' : 'remove_auction_lot'
      const result = await invokeRpc(rpcName, { p_tg_id: tgId, p_lot_id: body.lotId })
      if (sendRpcFailure(response, result)) return
      sendJson(response, 200, result)
      return
    }

    if (action === 'raid_hit') {
      const result = await invokeRpc('record_raid_hit', { p_tg_id: tgId })
      if (sendRpcFailure(response, result)) return
      sendJson(response, 200, result)
      return
    }

    sendJson(response, 422, { error: 'Unsupported action.' })
  } catch {
    console.error(`Game API action "${action}" failed.`)
    sendJson(response, 502, { error: 'Could not complete the game action.' })
  }
}
