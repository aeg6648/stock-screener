import { NextResponse } from 'next/server'
import { getDailyBars } from '@/lib/yahoo'
import { ALL_STRATEGIES } from '@/lib/strategies'
import { runBacktest } from '@/lib/backtest'
import type { BacktestResponse } from '@/types'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const symbol = (searchParams.get('symbol') ?? 'AAPL').toUpperCase()
  const range = searchParams.get('range') ?? '1y'

  const bars = await getDailyBars(symbol, range)
  if (bars.length < 40) {
    return NextResponse.json({ error: '데이터 부족' }, { status: 422 })
  }

  const results = ALL_STRATEGIES.map(s => runBacktest(bars, s))

  // rank by totalReturnPct
  results.sort((a, b) => b.totalReturnPct - a.totalReturnPct)

  const body: BacktestResponse = {
    symbol,
    from: bars[0].timestamp.toISOString().slice(0, 10),
    to: bars[bars.length - 1].timestamp.toISOString().slice(0, 10),
    barCount: bars.length,
    results,
  }

  return NextResponse.json(body, { headers: { 'Cache-Control': 'no-store' } })
}
