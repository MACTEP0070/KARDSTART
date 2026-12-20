import {
  authenticate,
  consumeRateLimit,
  findTonTransaction,
  getTonUsdPrice,
  getTonConfig,
  normalizeTonAddress,
  parseBody,
  sendJson,
  supabaseFetch,
} from '../_lib/ton'
import type { VercelRequest, VercelResponse } from '../_lib/ton'

interface DepositRow {
  tg_id: number
  tx_hash: string | null
  payload_ref: string
  amount_ton: string
  credited_usd: string
  status: string
}

function amountToNano(amount: string) {
  const match = /^(0|[1-9]\d*)(?:\.(\d{1,9}))?$/.exec(amount)
  if (!match) return null
  return BigInt(match[1]) * 1_000_000_000n + BigInt((match[2] ?? '').padEnd(9, '0') || '0')
}

export default async function handler(request: VercelRequest, response: VercelResponse) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST')
    sendJson(response, 405, { error: 'Method not allowed.' })
    return
  }

  const body = parseBody(request.body)
  if (!body) {
    sendJson(response, 400, { error: 'A valid request body is required.' })
    return
  }

  try {
    const auth = await authenticate(body)
    if ('status' in auth) {
      sendJson(response, auth.status, { error: auth.error })
      return
    }
    if (typeof body.payloadRef !== 'string' || !/^ks_[a-f\d]{32}$/.test(body.payloadRef)) {
      sendJson(response, 422, { error: 'A valid deposit reference is required.' })
      return
    }

    const rateLimit = await consumeRateLimit(auth.config, auth.telegram.user.id)
    if (!rateLimit.allowed) {
      response.setHeader('Retry-After', String(rateLimit.retry_after))
      sendJson(response, 429, { error: 'Too many verification requests. Try again later.' })
      return
    }

    const deposits = await supabaseFetch<DepositRow[]>(
      auth.config,
      `ton_deposits?select=tg_id,tx_hash,payload_ref,amount_ton,credited_usd,status&tg_id=eq.${auth.telegram.user.id}&payload_ref=eq.${encodeURIComponent(body.payloadRef)}&limit=1`,
    )
    const deposit = deposits[0]
    if (!deposit) {
      sendJson(response, 404, { error: 'Deposit request was not found.' })
      return
    }

    if (deposit.status === 'credited') {
      const players = await supabaseFetch<{ balance_usd: number | string }[]>(
        auth.config,
        `players?select=balance_usd&tg_id=eq.${auth.telegram.user.id}&limit=1`,
      )
      sendJson(response, 200, {
        status: 'credited',
        creditedUsd: Number(deposit.credited_usd),
        balanceUsd: Number(players[0]?.balance_usd),
      })
      return
    }

    const config = getTonConfig()
    if (!config) {
      sendJson(response, 503, { error: 'TON deposit server configuration is unavailable.' })
      return
    }
    const transaction = await findTonTransaction(config.treasuryAddress, deposit.payload_ref)
    if (!transaction) {
      sendJson(response, 200, { status: 'pending' })
      return
    }

    const expectedNano = amountToNano(deposit.amount_ton)
    if (
      transaction.bounced
      || transaction.aborted
      || normalizeTonAddress(transaction.destination) !== normalizeTonAddress(config.treasuryAddress)
      || !expectedNano
      || !/^\d+$/.test(transaction.valueNano)
      || BigInt(transaction.valueNano) !== expectedNano
    ) {
      sendJson(response, 409, { error: 'The on-chain transaction does not match the deposit request.' })
      return
    }

    const price = await getTonUsdPrice()
    const creditedUsd = Math.round((Number(expectedNano) / 1_000_000_000) * price * 100) / 100
    if (!Number.isFinite(creditedUsd) || creditedUsd <= 0) {
      sendJson(response, 502, { error: 'Could not calculate the deposit value.' })
      return
    }
    const result = await supabaseFetch<{ success: boolean; credited: boolean; balance_usd: number | string }>(
      auth.config,
      'rpc/credit_ton_deposit',
      {
        method: 'POST',
        body: JSON.stringify({
          p_tg_id: auth.telegram.user.id,
          p_payload_ref: deposit.payload_ref,
          p_tx_hash: transaction.hash,
          p_amount_ton: deposit.amount_ton,
          p_credited_usd: creditedUsd.toFixed(2),
        }),
      },
    )
    if (!result || result.success !== true || !Number.isFinite(Number(result.balance_usd))) {
      sendJson(response, 409, { error: 'The deposit could not be credited.' })
      return
    }

    sendJson(response, 200, {
      status: 'credited',
      creditedUsd,
      balanceUsd: Number(result.balance_usd),
      alreadyCredited: result.credited === false,
    })
  } catch (error) {
    console.error('Could not verify a TON deposit.', error instanceof Error ? error.message : 'Unknown error')
    sendJson(response, 502, { error: 'Transaction verification is temporarily unavailable.' })
  }
}
