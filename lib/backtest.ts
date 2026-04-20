import type { Bar, Trade, StrategyResult } from '@/types'
import type { StrategyDef } from './strategies'

export function runBacktest(bars: Bar[], strategy: StrategyDef): StrategyResult {
  const signals = strategy.generate(bars)
  const trades: Trade[] = []

  let position = false
  let entryIdx = 0
  let entryPrice = 0

  for (let i = 0; i < bars.length; i++) {
    const sig = signals[i]
    const bar = bars[i]

    if (!position && sig === 'buy') {
      // 다음 봉 시가로 진입
      const entryBar = bars[i + 1]
      if (!entryBar) break
      position = true
      entryIdx = i + 1
      entryPrice = entryBar.open
    } else if (position && sig === 'sell') {
      // 다음 봉 시가로 청산
      const exitBar = bars[i + 1]
      if (!exitBar) break
      const exitPrice = exitBar.open
      trades.push({
        entryDate: bars[entryIdx].timestamp.toISOString().slice(0, 10),
        exitDate: exitBar.timestamp.toISOString().slice(0, 10),
        entryPrice,
        exitPrice,
        pnlPct: ((exitPrice - entryPrice) / entryPrice) * 100,
      })
      position = false
    }
  }

  // 미청산 포지션: 마지막 봉 종가로 청산
  if (position) {
    const last = bars[bars.length - 1]
    trades.push({
      entryDate: bars[entryIdx].timestamp.toISOString().slice(0, 10),
      exitDate: last.timestamp.toISOString().slice(0, 10),
      entryPrice,
      exitPrice: last.close,
      pnlPct: ((last.close - entryPrice) / entryPrice) * 100,
    })
  }

  return {
    id: strategy.id,
    name: strategy.name,
    description: strategy.description,
    trades,
    totalReturnPct: calcTotalReturn(trades),
    winRate: calcWinRate(trades),
    tradeCount: trades.length,
    maxDrawdown: calcMaxDrawdown(trades),
    sharpe: calcSharpe(trades),
  }
}

function calcTotalReturn(trades: Trade[]): number {
  // compound PnL
  let equity = 1
  for (const t of trades) equity *= 1 + t.pnlPct / 100
  return (equity - 1) * 100
}

function calcWinRate(trades: Trade[]): number {
  if (trades.length === 0) return 0
  return (trades.filter(t => t.pnlPct > 0).length / trades.length) * 100
}

function calcMaxDrawdown(trades: Trade[]): number {
  let equity = 1
  let peak = 1
  let maxDD = 0
  for (const t of trades) {
    equity *= 1 + t.pnlPct / 100
    if (equity > peak) peak = equity
    const dd = (peak - equity) / peak
    if (dd > maxDD) maxDD = dd
  }
  return maxDD * 100
}

function calcSharpe(trades: Trade[]): number {
  if (trades.length < 2) return 0
  const returns = trades.map(t => t.pnlPct)
  const mean = returns.reduce((a, b) => a + b, 0) / returns.length
  const variance = returns.reduce((a, b) => a + (b - mean) ** 2, 0) / returns.length
  const std = Math.sqrt(variance)
  return std === 0 ? 0 : (mean / std) * Math.sqrt(252 / (returns.length || 1))
}
