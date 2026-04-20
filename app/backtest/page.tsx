'use client'

import { useState } from 'react'
import { Nav } from '@/components/Nav'
import type { BacktestResponse, StrategyResult } from '@/types'

const SYMBOLS = ['AAPL', 'NVDA', 'TSLA', 'MSFT', 'META', 'AMZN', 'GOOGL', 'AMD', 'PLTR', 'COIN', 'MSTR', 'SPY', 'QQQ']
const RANGES  = [
  { value: '3mo',  label: '3개월' },
  { value: '6mo',  label: '6개월' },
  { value: '1y',   label: '1년' },
  { value: '2y',   label: '2년' },
]

function medal(rank: number) {
  return rank === 0 ? '🥇' : rank === 1 ? '🥈' : rank === 2 ? '🥉' : `${rank + 1}위`
}

function colorReturn(v: number) {
  return v > 0 ? '#00e676' : v < 0 ? '#ff3d57' : '#555'
}

function fmt(v: number, dec = 2) {
  return (v >= 0 ? '+' : '') + v.toFixed(dec) + '%'
}

function MiniBar({ value, max }: { value: number; max: number }) {
  const pct = max === 0 ? 0 : Math.abs(value / max) * 100
  const color = value >= 0 ? '#00e676' : '#ff3d57'
  return (
    <div className="flex items-center gap-2">
      <div className="w-24 h-2 rounded bg-[#1a1a1a] overflow-hidden">
        <div style={{ width: `${pct}%`, background: color, height: '100%', borderRadius: 2 }} />
      </div>
      <span style={{ color, fontSize: 12, fontWeight: 600 }}>{fmt(value)}</span>
    </div>
  )
}

function TradeList({ trades }: { trades: StrategyResult['trades'] }) {
  const [open, setOpen] = useState(false)
  if (trades.length === 0) return <span className="text-[#444] text-xs">거래 없음</span>
  return (
    <div>
      <button
        onClick={() => setOpen(o => !o)}
        className="text-xs text-[#555] hover:text-[#888] underline"
      >
        {open ? '접기' : `${trades.length}건 보기`}
      </button>
      {open && (
        <div className="mt-2 max-h-40 overflow-y-auto space-y-1">
          {trades.map((t, i) => (
            <div key={i} className="flex gap-3 text-[11px] text-[#666]">
              <span>{t.entryDate}</span>
              <span className="text-[#444]">→</span>
              <span>{t.exitDate}</span>
              <span style={{ color: colorReturn(t.pnlPct), fontWeight: 600 }}>
                {fmt(t.pnlPct)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default function BacktestPage() {
  const [symbol, setSymbol] = useState('AAPL')
  const [customSymbol, setCustomSymbol] = useState('')
  const [range, setRange] = useState('1y')
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<BacktestResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  const run = async () => {
    const sym = customSymbol.trim().toUpperCase() || symbol
    setLoading(true)
    setError(null)
    setData(null)
    try {
      const res = await fetch(`/api/backtest?symbol=${sym}&range=${range}`)
      if (!res.ok) {
        const j = await res.json()
        throw new Error(j.error ?? `HTTP ${res.status}`)
      }
      setData(await res.json())
    } catch (e) {
      setError(e instanceof Error ? e.message : '오류 발생')
    } finally {
      setLoading(false)
    }
  }

  const maxReturn = data ? Math.max(...data.results.map(r => Math.abs(r.totalReturnPct))) : 0

  return (
    <main className="min-h-screen bg-black text-white p-6 font-mono">
      <Nav />

      <h1 className="text-xl font-bold mb-1">전략 백테스트</h1>
      <p className="text-[#555] text-sm mb-6">과거 일봉 데이터로 5가지 전략 성과를 비교합니다.</p>

      {/* 설정 */}
      <div className="flex flex-wrap gap-3 mb-6 items-end">
        <div>
          <label className="block text-[10px] text-[#555] mb-1 tracking-widest uppercase">종목</label>
          <select
            value={symbol}
            onChange={e => { setSymbol(e.target.value); setCustomSymbol('') }}
            className="bg-[#0e0e0e] border border-[#222] text-white px-3 py-2 rounded text-sm focus:outline-none focus:border-[#00e676]"
          >
            {SYMBOLS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-[10px] text-[#555] mb-1 tracking-widest uppercase">직접 입력</label>
          <input
            type="text"
            placeholder="예: SMCI"
            value={customSymbol}
            onChange={e => setCustomSymbol(e.target.value.toUpperCase())}
            className="bg-[#0e0e0e] border border-[#222] text-white px-3 py-2 rounded text-sm w-28 focus:outline-none focus:border-[#00e676] placeholder:text-[#333]"
          />
        </div>
        <div>
          <label className="block text-[10px] text-[#555] mb-1 tracking-widest uppercase">기간</label>
          <select
            value={range}
            onChange={e => setRange(e.target.value)}
            className="bg-[#0e0e0e] border border-[#222] text-white px-3 py-2 rounded text-sm focus:outline-none focus:border-[#00e676]"
          >
            {RANGES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
        </div>
        <button
          onClick={run}
          disabled={loading}
          className="px-5 py-2 rounded text-sm font-bold tracking-wide transition-opacity"
          style={{
            background: loading ? '#1a1a1a' : '#00e676',
            color: loading ? '#444' : '#000',
          }}
        >
          {loading ? '분석 중...' : '백테스트 실행'}
        </button>
      </div>

      {error && (
        <div className="text-[#ff3d57] text-sm mb-4 border border-[#ff3d5733] rounded px-4 py-2 bg-[#ff3d5710]">
          {error}
        </div>
      )}

      {/* 결과 */}
      {data && (
        <>
          <div className="text-[#444] text-xs mb-4">
            {data.symbol} · {data.from} ~ {data.to} · {data.barCount}거래일
          </div>

          {/* 순위 카드 */}
          <div className="grid grid-cols-1 gap-3 mb-6">
            {data.results.map((r, rank) => (
              <div
                key={r.id}
                className="border rounded-lg p-4"
                style={{
                  borderColor: rank === 0 ? '#00e67644' : '#1a1a1a',
                  background: rank === 0 ? '#00e67608' : '#0a0a0a',
                }}
              >
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div>
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-base">{medal(rank)}</span>
                      <span className="font-bold text-white">{r.name}</span>
                    </div>
                    <p className="text-[#555] text-xs mb-3">{r.description}</p>
                    <MiniBar value={r.totalReturnPct} max={maxReturn} />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-2 text-xs">
                    <Metric label="총 수익률" value={fmt(r.totalReturnPct)} color={colorReturn(r.totalReturnPct)} />
                    <Metric label="승률" value={r.tradeCount > 0 ? r.winRate.toFixed(1) + '%' : '—'} color="#aaa" />
                    <Metric label="거래 수" value={String(r.tradeCount)} color="#aaa" />
                    <Metric label="최대 낙폭" value={r.maxDrawdown > 0 ? '-' + r.maxDrawdown.toFixed(1) + '%' : '0%'} color={r.maxDrawdown > 10 ? '#ff3d57' : '#aaa'} />
                    <Metric label="샤프 지수" value={r.sharpe.toFixed(2)} color="#aaa" />
                    <div className="col-span-2 sm:col-span-3">
                      <span className="text-[#444] block mb-1">거래 내역</span>
                      <TradeList trades={r.trades} />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* 최고 전략 요약 */}
          {data.results[0]?.tradeCount > 0 && (
            <div className="border border-[#00e67633] rounded-lg px-4 py-3 bg-[#00e67608] text-sm">
              <span className="text-[#00e676] font-bold">최고 전략:</span>{' '}
              <span className="text-white">{data.results[0].name}</span>
              <span className="text-[#555]"> — {data.symbol} {data.barCount}거래일 기준 총 수익률 </span>
              <span style={{ color: colorReturn(data.results[0].totalReturnPct) }} className="font-bold">
                {fmt(data.results[0].totalReturnPct)}
              </span>
            </div>
          )}
        </>
      )}
    </main>
  )
}

function Metric({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div>
      <span className="text-[#444] block text-[10px] mb-0.5">{label}</span>
      <span style={{ color }} className="font-semibold">{value}</span>
    </div>
  )
}
