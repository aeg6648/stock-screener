import type { Bar } from '@/types'

const YF_URL = 'https://query2.finance.yahoo.com/v8/finance/chart'

const HEADERS = {
  'User-Agent': 'Mozilla/5.0',
  'Accept': 'application/json',
}

interface YFResponse {
  chart: {
    result: Array<{
      meta: {
        regularMarketPrice: number
        regularMarketChange?: number
        previousClose?: number
        regularMarketVolume?: number
        chartPreviousClose?: number
      }
      timestamp: number[]
      indicators: {
        quote: Array<{
          open: (number | null)[]
          high: (number | null)[]
          low: (number | null)[]
          close: (number | null)[]
          volume: (number | null)[]
        }>
      }
    }>
    error: unknown
  }
}

async function fetchChart(symbol: string, interval: string, range: string): Promise<YFResponse> {
  const url = `${YF_URL}/${symbol}?interval=${interval}&range=${range}`
  const res = await fetch(url, { headers: HEADERS, next: { revalidate: 0 } })
  if (!res.ok) throw new Error(`Yahoo Finance ${res.status} for ${symbol}`)
  return res.json()
}

function parseBars(data: YFResponse): Bar[] {
  const result = data.chart.result?.[0]
  if (!result) return []

  const ts = result.timestamp ?? []
  const q = result.indicators.quote[0]

  return ts
    .map((t, i) => ({
      timestamp: new Date(t * 1000),
      open: q.open[i] ?? 0,
      high: q.high[i] ?? 0,
      low: q.low[i] ?? 0,
      close: q.close[i] ?? 0,
      volume: q.volume[i] ?? 0,
    }))
    .filter(b => b.close > 0 && b.volume > 0)
}

export async function getTodayBars(symbol: string): Promise<Bar[]> {
  try {
    const data = await fetchChart(symbol, '1m', '1d')
    return parseBars(data)
  } catch {
    return []
  }
}

// 일봉 히스토리 (백테스트용) — 최대 1년
export async function getDailyBars(symbol: string, range = '1y'): Promise<Bar[]> {
  try {
    const data = await fetchChart(symbol, '1d', range)
    return parseBars(data)
  } catch {
    return []
  }
}

export async function getQuote(symbol: string) {
  try {
    const data = await fetchChart(symbol, '1d', '5d')
    const meta = data.chart.result?.[0]?.meta
    if (!meta) return { price: 0, change: 0, changePercent: 0, volume: 0 }

    const price = meta.regularMarketPrice ?? 0
    const prev = meta.chartPreviousClose ?? meta.previousClose ?? price
    const change = price - prev
    const changePercent = prev > 0 ? (change / prev) * 100 : 0

    return {
      price,
      change,
      changePercent,
      volume: meta.regularMarketVolume ?? 0,
    }
  } catch {
    return { price: 0, change: 0, changePercent: 0, volume: 0 }
  }
}
