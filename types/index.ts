export interface Bar {
  timestamp: Date
  open: number
  high: number
  low: number
  close: number
  volume: number
}

export interface ORBResult {
  high: number
  low: number
  isComplete: boolean
}

export type Signal =
  | 'ORB_UP'
  | 'ORB_DOWN'
  | 'VWAP_UP'
  | 'VWAP_DOWN'
  | 'NORMAL'

export interface ScreenerRow {
  symbol: string
  price: number
  change: number
  changePercent: number
  volume: number
  vwap: number
  vwapDeviation: number
  orbHigh: number
  orbLow: number
  orbComplete: boolean
  signal: Signal
  rsi: number
  emaSignal: 'bullish' | 'bearish' | 'neutral'
  barsCount: number
  updatedAt: string
}

// ── Backtest ────────────────────────────────────────────────
export interface Trade {
  entryDate: string
  exitDate: string
  entryPrice: number
  exitPrice: number
  pnlPct: number
}

export interface StrategyResult {
  id: string
  name: string
  description: string
  totalReturnPct: number
  winRate: number
  tradeCount: number
  maxDrawdown: number
  sharpe: number
  trades: Trade[]
}

export interface BacktestResponse {
  symbol: string
  from: string
  to: string
  barCount: number
  results: StrategyResult[]
}
