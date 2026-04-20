import type { Bar, ORBResult, Signal } from '@/types'

export function calculateVWAP(bars: Bar[]): number {
  let tpv = 0
  let vol = 0
  for (const bar of bars) {
    const tp = (bar.high + bar.low + bar.close) / 3
    tpv += tp * bar.volume
    vol += bar.volume
  }
  return vol > 0 ? tpv / vol : 0
}

export function calculateORB(bars: Bar[], minutes = 15): ORBResult {
  if (bars.length === 0) return { high: 0, low: 0, isComplete: false }
  const opening = bars.slice(0, minutes)
  return {
    high: Math.max(...opening.map(b => b.high)),
    low: Math.min(...opening.map(b => b.low)),
    isComplete: bars.length >= minutes,
  }
}

export function detectSignal(
  price: number,
  vwap: number,
  orb: ORBResult,
  vwapThreshold = 0.02,
): Signal {
  if (!orb.isComplete || orb.high === 0) return 'NORMAL'
  if (price > orb.high) return 'ORB_UP'
  if (price < orb.low) return 'ORB_DOWN'
  if (vwap > 0) {
    const dev = (price - vwap) / vwap
    if (dev > vwapThreshold) return 'VWAP_UP'
    if (dev < -vwapThreshold) return 'VWAP_DOWN'
  }
  return 'NORMAL'
}

// ── EMA ─────────────────────────────────────────────────────
export function calculateEMA(closes: number[], period: number): number[] {
  if (closes.length < period) return []
  const k = 2 / (period + 1)
  const result: number[] = []
  let ema = closes.slice(0, period).reduce((a, b) => a + b, 0) / period
  result.push(ema)
  for (let i = period; i < closes.length; i++) {
    ema = closes[i] * k + ema * (1 - k)
    result.push(ema)
  }
  return result
}

// ── RSI ─────────────────────────────────────────────────────
export function calculateRSI(closes: number[], period = 14): number[] {
  if (closes.length < period + 1) return []
  const result: number[] = []
  let avgGain = 0
  let avgLoss = 0

  for (let i = 1; i <= period; i++) {
    const diff = closes[i] - closes[i - 1]
    if (diff > 0) avgGain += diff
    else avgLoss -= diff
  }
  avgGain /= period
  avgLoss /= period

  const push = () => {
    if (avgLoss === 0) { result.push(100); return }
    const rs = avgGain / avgLoss
    result.push(100 - 100 / (1 + rs))
  }
  push()

  for (let i = period + 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1]
    const gain = diff > 0 ? diff : 0
    const loss = diff < 0 ? -diff : 0
    avgGain = (avgGain * (period - 1) + gain) / period
    avgLoss = (avgLoss * (period - 1) + loss) / period
    push()
  }
  return result
}

// ── MACD ─────────────────────────────────────────────────────
export interface MACDPoint {
  macd: number
  signal: number
  histogram: number
}

export function calculateMACD(
  closes: number[],
  fast = 12,
  slow = 26,
  signalPeriod = 9,
): MACDPoint[] {
  const emaFast = calculateEMA(closes, fast)
  const emaSlow = calculateEMA(closes, slow)
  if (emaFast.length === 0 || emaSlow.length === 0) return []

  // emaSlow starts (slow-fast) bars later than emaFast
  const offset = slow - fast
  const macdLine = emaSlow.map((s, i) => emaFast[i + offset] - s)

  const signalLine = calculateEMA(macdLine, signalPeriod)
  if (signalLine.length === 0) return []

  const sigOffset = signalPeriod - 1
  return signalLine.map((sig, i) => ({
    macd: macdLine[i + sigOffset],
    signal: sig,
    histogram: macdLine[i + sigOffset] - sig,
  }))
}

// ── 스크리너용 헬퍼 ─────────────────────────────────────────
export function latestRSI(bars: Bar[], period = 14): number {
  const closes = bars.map(b => b.close)
  const rsi = calculateRSI(closes, period)
  return rsi.length > 0 ? rsi[rsi.length - 1] : 0
}

export function latestEMASignal(bars: Bar[]): 'bullish' | 'bearish' | 'neutral' {
  const closes = bars.map(b => b.close)
  const ema9 = calculateEMA(closes, 9)
  const ema26 = calculateEMA(closes, 26)
  if (ema9.length === 0 || ema26.length === 0) return 'neutral'
  const last9 = ema9[ema9.length - 1]
  const last26 = ema26[ema26.length - 1]
  if (last9 > last26 * 1.001) return 'bullish'
  if (last9 < last26 * 0.999) return 'bearish'
  return 'neutral'
}
