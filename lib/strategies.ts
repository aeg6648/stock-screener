import type { Bar } from '@/types'
import { calculateEMA, calculateRSI, calculateMACD } from './calculations'

export type BarSignal = 'buy' | 'sell' | 'hold'

export interface StrategyDef {
  id: string
  name: string
  description: string
  generate: (bars: Bar[]) => BarSignal[]
}

// ── EMA 골든/데드 크로스 (EMA9 vs EMA26) ──────────────────
const emaCross: StrategyDef = {
  id: 'ema_cross',
  name: 'EMA 크로스 (9/26)',
  description: 'EMA9가 EMA26 위로 돌파 시 매수, 아래로 이탈 시 매도',
  generate(bars) {
    const closes = bars.map(b => b.close)
    const ema9 = calculateEMA(closes, 9)
    const ema26 = calculateEMA(closes, 26)
    if (ema9.length === 0 || ema26.length === 0) return bars.map(() => 'hold')

    // ema9[i] aligns with closes[8+i], ema26[i] aligns with closes[25+i]
    // Both aligned to ema26 index (26-1=25 warmup)
    const offset = 26 - 9  // = 17
    const signals: BarSignal[] = bars.map(() => 'hold')

    for (let i = 1; i < ema26.length; i++) {
      const barIdx = 25 + i
      const prev9 = ema9[i - 1 + offset]
      const curr9 = ema9[i + offset]
      const prev26 = ema26[i - 1]
      const curr26 = ema26[i]
      if (prev9 <= prev26 && curr9 > curr26) signals[barIdx] = 'buy'
      else if (prev9 >= prev26 && curr9 < curr26) signals[barIdx] = 'sell'
    }
    return signals
  },
}

// ── RSI 과매도/과매수 ──────────────────────────────────────
const rsiReversion: StrategyDef = {
  id: 'rsi_reversion',
  name: 'RSI 반전 (14)',
  description: 'RSI < 30 과매도 시 매수, RSI > 70 과매수 시 매도',
  generate(bars) {
    const closes = bars.map(b => b.close)
    const rsi = calculateRSI(closes, 14)
    if (rsi.length === 0) return bars.map(() => 'hold')

    const signals: BarSignal[] = bars.map(() => 'hold')
    // rsi[0] aligns with closes[14]
    for (let i = 0; i < rsi.length; i++) {
      const barIdx = 14 + i
      if (rsi[i] < 30) signals[barIdx] = 'buy'
      else if (rsi[i] > 70) signals[barIdx] = 'sell'
    }
    return signals
  },
}

// ── MACD 시그널 크로스 ─────────────────────────────────────
const macdCross: StrategyDef = {
  id: 'macd_cross',
  name: 'MACD 크로스 (12/26/9)',
  description: 'MACD가 시그널선 위로 돌파 시 매수, 아래로 이탈 시 매도',
  generate(bars) {
    const closes = bars.map(b => b.close)
    const macd = calculateMACD(closes)
    if (macd.length === 0) return bars.map(() => 'hold')

    // warmup: slow(26) + signal(9) - 2 = 33 bars
    const warmup = 26 + 9 - 2
    const signals: BarSignal[] = bars.map(() => 'hold')

    for (let i = 1; i < macd.length; i++) {
      const barIdx = warmup + i
      if (barIdx >= bars.length) break
      const prev = macd[i - 1]
      const curr = macd[i]
      if (prev.macd <= prev.signal && curr.macd > curr.signal) signals[barIdx] = 'buy'
      else if (prev.macd >= prev.signal && curr.macd < curr.signal) signals[barIdx] = 'sell'
    }
    return signals
  },
}

// ── ORB 모멘텀 (일봉 기반 단순화) ─────────────────────────
// 오늘 시가가 어제 고점 돌파 → 매수 / 어제 저점 이탈 → 매도
const orbMomentum: StrategyDef = {
  id: 'orb_momentum',
  name: 'ORB 모멘텀 (일봉)',
  description: '오늘 시가가 전일 고점 돌파 시 매수, 전일 저점 이탈 시 매도',
  generate(bars) {
    const signals: BarSignal[] = bars.map(() => 'hold')
    for (let i = 1; i < bars.length; i++) {
      const prev = bars[i - 1]
      const curr = bars[i]
      if (curr.open > prev.high) signals[i] = 'buy'
      else if (curr.open < prev.low) signals[i] = 'sell'
    }
    return signals
  },
}

// ── VWAP 이탈 (일봉 — 종가 vs 5일 평균가격) ───────────────
const vwapDeviation: StrategyDef = {
  id: 'vwap_deviation',
  name: 'VWAP 이탈 (5일)',
  description: '종가가 5일 평균가격 2% 상향 돌파 시 매수, 2% 하향 시 매도',
  generate(bars) {
    const signals: BarSignal[] = bars.map(() => 'hold')
    const period = 5
    for (let i = period; i < bars.length; i++) {
      const window = bars.slice(i - period, i)
      let tpv = 0, vol = 0
      for (const b of window) {
        tpv += ((b.high + b.low + b.close) / 3) * b.volume
        vol += b.volume
      }
      const vwap = vol > 0 ? tpv / vol : 0
      const dev = vwap > 0 ? (bars[i].close - vwap) / vwap : 0
      if (dev > 0.02) signals[i] = 'buy'
      else if (dev < -0.02) signals[i] = 'sell'
    }
    return signals
  },
}

export const ALL_STRATEGIES: StrategyDef[] = [
  emaCross,
  rsiReversion,
  macdCross,
  orbMomentum,
  vwapDeviation,
]
