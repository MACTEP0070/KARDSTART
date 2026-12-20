import {
  authenticate,
  getTonUsdPrice,
  parseBody,
  sendJson,
  supabaseFetch,
} from '../_lib/ton'
import type { VercelRequest, VercelResponse } from '../_lib/ton'

function parseNanoAmount(value: unknown) {
  if (typeof value !== 'number' && typeof value !== 'string') return null
  const text = String(value).trim()
  const match = /^(0|[1-9]\d*)(?:\.(\d{1,9}))?$/.exec(text)
  if (!match) return null
  const whole = BigInt(match[1])
  const fraction = BigInt((match[2] ?? '').padEnd(9, '0') || '0')
  const nano = whole * 1_000_000_000n + fraction
  return nano > 0n && nano <= 1_000_000_000_000n ? nano : null
}

function nanoToTon(nano: bigint) {
  const whole = nano / 1_000_000_000n
  const fraction = (nano % 1_000_000_000n).toString().padStart(9, '0').replace(/0+$/, '')
  return fraction ? `${whole}.${fraction}` : whole.toString()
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

    const currency = body.currency
    if (currency !== 'usd' && currency !== 'ton') {
      sendJson(response, 422, { error: 'Choose USD or TON as the deposit amount.' })
      return
    }

    const amount = Number(body.amount)
    if (!Number.isFinite(amount) || amount <= 0) {
      sendJson(response, 422, { error: 'A positive deposit amount is required.' })
      return
    }

    const price = await getTonUsdPrice()
    let amountNano: bigint
    if (currency === 'usd') {
      if (amount < 1 || amount > 500 || Math.round(amount * 100) !== amount * 100) {
        sendJson(response, 422, { error: 'USD deposits must be between $1 and $500.' })
        return
      }
      amountNano = BigInt(Math.round((amount / price) * 1_000_000_000))
    } else {
      const parsed = parseNanoAmount(body.amount)
      if (!parsed || amount < 0.01 || amount > 1_000) {
        sendJson(response, 422, { error: 'TON deposits must be between 0.01 and 1,000 TON.' })
        return
      }
      amountNano = parsed
    }

    if (amountNano < 10_000_000n || amountNano > 1_000_000_000_000n) {
      sendJson(response, 422, { error: 'The requested deposit amount is outside the supported range.' })
      return
    }

    const tgId = auth.telegram.user.id
    await supabaseFetch(auth.config, 'players?on_conflict=tg_id', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({ tg_id: tgId, updated_at: new Date().toISOString() }),
    })

    const payloadRef = `ks_${crypto.randomUUID().replace(/-/g, '')}`
    const amountTon = nanoToTon(amountNano)
    await supabaseFetch(auth.config, 'ton_deposits', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({
        tg_id: tgId,
        payload_ref: payloadRef,
        amount_ton: amountTon,
        credited_usd: 0,
        status: 'pending',
      }),
    })

    const estimatedUsd = Math.round((Number(amountNano) / 1_000_000_000) * price * 100) / 100
    sendJson(response, 200, {
      payloadRef,
      comment: payloadRef,
      treasuryAddress: auth.config.treasuryAddress,
      amountNano: amountNano.toString(),
      amountTon,
      rateUsd: price,
      estimatedUsd,
    })
  } catch (error) {
    console.error('Could not create a TON deposit intent.', error instanceof Error ? error.message : 'Unknown error')
    sendJson(response, 502, { error: 'Could not create the deposit request. Try again later.' })
  }
}
