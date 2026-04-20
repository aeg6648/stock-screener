'use client'

import type { ScreenerRow, Signal } from '@/types'

const SIGNAL_META: Record<Signal, { label: string; color: string; bg: string }> = {
  ORB_UP:    { label: 'ORB 돌파↑', color: '#00e676', bg: 'rgba(0,230,118,0.12)' },
  ORB_DOWN:  { label: 'ORB 돌파↓', color: '#ff3d57', bg: 'rgba(255,61,87,0.12)' },
  VWAP_UP:   { label: 'VWAP↑',    color: '#ffaa00', bg: 'rgba(255,170,0,0.12)' },
  VWAP_DOWN: { label: 'VWAP↓',    color: '#ff6b8a', bg: 'rgba(255,107,138,0.12)' },
  NORMAL:    { label: '정상',      color: '#555',    bg: 'transparent' },
}

function fmt(n: number, dec = 2) { return n.toFixed(dec) }

function fmtVol(v: number) {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`
  if (v >= 1_000) return `${(v / 1_000).toFixed(0)}K`
  return String(v)
}

function SignalBadge({ signal }: { signal: Signal }) {
  const m = SIGNAL_META[signal]
  return (
    <span
      className="px-2 py-0.5 rounded text-xs font-semibold tracking-wide whitespace-nowrap"
      style={{ color: m.color, background: m.bg, border: `1px solid ${m.color}33` }}
    >
      {m.label}
    </span>
  )
}

function RSIBadge({ rsi }: { rsi: number }) {
  const color = rsi >= 70 ? '#ff3d57' : rsi <= 30 ? '#00e676' : '#666'
  const label = rsi >= 70 ? '과매수' : rsi <= 30 ? '과매도' : '중립'
  return (
    <span className="flex items-center gap-1 text-xs">
      <span style={{ color }} className="font-bold">{rsi > 0 ? fmt(rsi, 1) : '—'}</span>
      {rsi > 0 && (
        <span style={{ color, opacity: 0.7 }} className="text-[10px]">({label})</span>
      )}
    </span>
  )
}

function EMABadge({ signal }: { signal: ScreenerRow['emaSignal'] }) {
  const map = {
    bullish: { label: '↑ 강세', color: '#00e676' },
    bearish: { label: '↓ 약세', color: '#ff3d57' },
    neutral: { label: '—',     color: '#444' },
  }
  const m = map[signal]
  return <span style={{ color: m.color }} className="text-xs font-semibold">{m.label}</span>
}

function SkeletonRow() {
  return (
    <tr className="border-b border-[#1a1a1a]">
      {Array.from({ length: 11 }).map((_, i) => (
        <td key={i} className="px-3 py-3">
          <div className="h-4 bg-[#1a1a1a] rounded animate-pulse" style={{ width: `${60 + (i % 3) * 20}%` }} />
        </td>
      ))}
    </tr>
  )
}

interface Props {
  data: ScreenerRow[]
  loading: boolean
}

export function ScreenerTable({ data, loading }: Props) {
  const headers = [
    { label: '종목',       align: 'left' },
    { label: '현재가',     align: 'right' },
    { label: '등락률',     align: 'right' },
    { label: '거래량',     align: 'right' },
    { label: 'VWAP',      align: 'right' },
    { label: 'VWAP이탈%', align: 'right' },
    { label: 'ORB 고점',  align: 'right' },
    { label: 'ORB 저점',  align: 'right' },
    { label: 'RSI(14)',   align: 'center' },
    { label: 'EMA추세',   align: 'center' },
    { label: '시그널',    align: 'center' },
  ]

  return (
    <div className="overflow-x-auto rounded-lg border border-[#1e1e1e]">
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr className="border-b border-[#1e1e1e] bg-[#0e0e0e]">
            {headers.map(h => (
              <th
                key={h.label}
                className={`px-3 py-3 text-[10px] font-semibold tracking-widest text-[#555] uppercase whitespace-nowrap text-${h.align}`}
              >
                {h.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading
            ? Array.from({ length: 14 }).map((_, i) => <SkeletonRow key={i} />)
            : data.map(row => {
                const isUp = row.changePercent >= 0
                const priceColor = isUp ? '#00e676' : '#ff3d57'
                const devColor = row.vwapDeviation > 0 ? '#00e676' : row.vwapDeviation < 0 ? '#ff3d57' : '#555'
                const isAlert = row.signal !== 'NORMAL'

                return (
                  <tr
                    key={row.symbol}
                    className="border-b border-[#141414] transition-colors hover:bg-[#0f0f0f]"
                    style={isAlert ? { background: SIGNAL_META[row.signal].bg } : {}}
                  >
                    <td className="px-3 py-3 font-bold tracking-wide text-white">
                      {row.symbol}
                      {!row.orbComplete && (
                        <span className="ml-2 text-[10px] text-[#444] font-normal">({row.barsCount}분)</span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right font-semibold" style={{ color: priceColor }}>
                      ${fmt(row.price)}
                    </td>
                    <td className="px-3 py-3 text-right text-xs" style={{ color: priceColor }}>
                      {isUp ? '+' : ''}{fmt(row.changePercent)}%
                    </td>
                    <td className="px-3 py-3 text-right text-[#666]">{fmtVol(row.volume)}</td>
                    <td className="px-3 py-3 text-right text-[#888]">
                      {row.vwap > 0 ? `$${fmt(row.vwap)}` : '—'}
                    </td>
                    <td className="px-3 py-3 text-right text-xs font-semibold" style={{ color: devColor }}>
                      {row.vwap > 0 ? `${row.vwapDeviation >= 0 ? '+' : ''}${fmt(row.vwapDeviation)}%` : '—'}
                    </td>
                    <td className="px-3 py-3 text-right text-[#555] text-xs">
                      {row.orbHigh > 0 ? `$${fmt(row.orbHigh)}` : '—'}
                    </td>
                    <td className="px-3 py-3 text-right text-[#555] text-xs">
                      {row.orbLow > 0 ? `$${fmt(row.orbLow)}` : '—'}
                    </td>
                    <td className="px-3 py-3 text-center"><RSIBadge rsi={row.rsi} /></td>
                    <td className="px-3 py-3 text-center"><EMABadge signal={row.emaSignal} /></td>
                    <td className="px-3 py-3 text-center"><SignalBadge signal={row.signal} /></td>
                  </tr>
                )
              })}
        </tbody>
      </table>
    </div>
  )
}
