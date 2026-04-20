import { NextResponse } from 'next/server'
import { getTodayBars, getDailyBars, getQuote } from '@/lib/yahoo'
import { calculateVWAP, calculateORB, detectSignal, latestRSI, latestEMASignal } from '@/lib/calculations'
import { formatAlert, sendTelegram } from '@/lib/telegram'
import { WATCHLIST } from '@/lib/watchlist'
import type { ScreenerRow, Signal } from '@/types'

const lastSignalMap = new Map<string, Signal>()

async function processSymbol(symbol: string): Promise<ScreenerRow | null> {
  try {
    const [bars, quote, dailyBars] = await Promise.all([
      getTodayBars(symbol),
      getQuote(symbol),
      getDailyBars(symbol, '3mo'),
    ])

    if (quote.price === 0) return null

    const vwap = calculateVWAP(bars)
    const orb = calculateORB(bars, 15)
    const signal = detectSignal(quote.price, vwap, orb)
    const rsi = latestRSI(dailyBars)
    const emaSignal = latestEMASignal(dailyBars)

    const prev = lastSignalMap.get(symbol)
    if (signal !== 'NORMAL' && signal !== prev) {
      sendTelegram(formatAlert(symbol, signal, quote.price, vwap, orb)).catch(() => {})
    }
    if (signal === 'NORMAL') lastSignalMap.delete(symbol)
    else lastSignalMap.set(symbol, signal)

    return {
      symbol,
      price: quote.price,
      change: quote.change,
      changePercent: quote.changePercent,
      volume: quote.volume,
      vwap: Number(vwap.toFixed(2)),
      vwapDeviation: vwap > 0 ? ((quote.price - vwap) / vwap) * 100 : 0,
      orbHigh: orb.high,
      orbLow: orb.low,
      orbComplete: orb.isComplete,
      signal,
      rsi: Number(rsi.toFixed(1)),
      emaSignal,
      barsCount: bars.length,
      updatedAt: new Date().toISOString(),
    }
  } catch {
    return null
  }
}

export async function GET() {
  const results = await Promise.allSettled(
    WATCHLIST.map(s => processSymbol(s))
  )

  const rows: ScreenerRow[] = results
    .filter(r => r.status === 'fulfilled' && r.value !== null)
    .map(r => (r as PromiseFulfilledResult<ScreenerRow>).value)

  rows.sort((a, b) => {
    const rank = (s: Signal) =>
      s === 'ORB_UP' || s === 'ORB_DOWN' ? 0
      : s === 'VWAP_UP' || s === 'VWAP_DOWN' ? 1
      : 2
    return rank(a.signal) - rank(b.signal)
  })

  return NextResponse.json(rows, { headers: { 'Cache-Control': 'no-store' } })
}
