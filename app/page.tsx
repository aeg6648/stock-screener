'use client'

import { useState, useEffect, useCallback } from 'react'
import { ScreenerTable } from '@/components/ScreenerTable'
import { Nav } from '@/components/Nav'
import type { ScreenerRow } from '@/types'

const REFRESH_INTERVAL = 60_000 // 1분

function Dot({ active }: { active: boolean }) {
  return (
    <span
      className="inline-block w-2 h-2 rounded-full"
      style={{
        background: active ? '#00e676' : '#333',
        boxShadow: active ? '0 0 6px #00e676' : 'none',
        animation: active ? 'pulse 2s infinite' : 'none',
      }}
    />
  )
}

export default function ScreenerPage() {
  const [data, setData] = useState<ScreenerRow[]>([])
  const [loading, setLoading] = useState(true)
  const [fetching, setFetching] = useState(false)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const [nextRefresh, setNextRefresh] = useState(REFRESH_INTERVAL / 1000)
  const [error, setError] = useState<string | null>(null)

  const fetchData = useCallback(async () => {
    setFetching(true)
    setError(null)
    try {
      const res = await fetch('/api/screener')
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const json: ScreenerRow[] = await res.json()
      setData(json)
      setLastUpdated(new Date())
      setNextRefresh(REFRESH_INTERVAL / 1000)
    } catch (e) {
      setError(e instanceof Error ? e.message : '데이터 로드 실패')
    } finally {
      setLoading(false)
      setFetching(false)
    }
  }, [])

  // 최초 로드
  useEffect(() => { fetchData() }, [fetchData])

  // 자동 새로고침
  useEffect(() => {
    const interval = setInterval(fetchData, REFRESH_INTERVAL)
    return () => clearInterval(interval)
  }, [fetchData])

  // 카운트다운
  useEffect(() => {
    if (loading) return
    const timer = setInterval(() => {
      setNextRefresh(prev => (prev <= 1 ? REFRESH_INTERVAL / 1000 : prev - 1))
    }, 1000)
    return () => clearInterval(timer)
  }, [loading])

  const alertCount = data.filter(d => d.signal !== 'NORMAL').length

  return (
    <main className="min-h-screen bg-[#080808]">
      {/* 헤더 */}
      <header className="sticky top-0 z-10 border-b border-[#1a1a1a] bg-[#080808]/95 backdrop-blur px-6 py-4">
        <div className="max-w-screen-xl mx-auto flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <Dot active={!loading && !error} />
            <div>
              <h1 className="text-base font-bold tracking-tight text-white">
                ORB · VWAP Scanner
              </h1>
              <p className="text-[11px] text-[#444] mt-0.5">
                미국주식 기술적 스크리너 — 15분 ORB · VWAP 이탈 감지
              </p>
            </div>
          </div>

          <div className="flex items-center gap-6 text-[11px] text-[#555]">
            {alertCount > 0 && (
              <span className="text-[#ffaa00] font-semibold">
                ⚡ 시그널 {alertCount}개
              </span>
            )}
            {lastUpdated && (
              <span>
                업데이트: {lastUpdated.toLocaleTimeString('ko-KR')}
              </span>
            )}
            {!loading && (
              <span>
                {fetching ? '새로고침 중...' : `${nextRefresh}s 후 갱신`}
              </span>
            )}
            <button
              onClick={fetchData}
              disabled={fetching}
              className="px-3 py-1 rounded border border-[#2a2a2a] text-[#888] hover:text-white hover:border-[#444] transition-colors disabled:opacity-40"
            >
              {fetching ? '⟳' : '새로고침'}
            </button>
          </div>
        </div>
      </header>

      {/* 네비게이션 */}
      <div className="max-w-screen-xl mx-auto px-6 pt-5">
        <Nav />
      </div>

      {/* 범례 */}
      <div className="max-w-screen-xl mx-auto px-6 pb-3 flex flex-wrap gap-4 text-[11px] text-[#555]">
        {[
          { color: '#00e676', label: 'ORB 돌파↑ — 가격이 ORB 고점 돌파' },
          { color: '#ff3d57', label: 'ORB 돌파↓ — 가격이 ORB 저점 하향' },
          { color: '#ffaa00', label: 'VWAP↑ — VWAP 2% 이상 상회' },
          { color: '#ff6b8a', label: 'VWAP↓ — VWAP 2% 이상 하회' },
        ].map(({ color, label }) => (
          <span key={label} className="flex items-center gap-1.5">
            <span className="inline-block w-2 h-2 rounded-full" style={{ background: color }} />
            {label}
          </span>
        ))}
        <span className="text-[#333]">|</span>
        <span>ORB 박스: 장 시작 후 15분 고저점 기준</span>
      </div>

      {/* 에러 */}
      {error && (
        <div className="max-w-screen-xl mx-auto px-6 pb-3">
          <div className="text-[#ff3d57] text-xs px-3 py-2 rounded border border-[#ff3d5733] bg-[#ff3d5710]">
            ⚠ {error}
          </div>
        </div>
      )}

      {/* 테이블 */}
      <div className="max-w-screen-xl mx-auto px-6 pb-10">
        <ScreenerTable data={data} loading={loading} />

        <p className="mt-4 text-[10px] text-[#333] text-center leading-relaxed">
          본 서비스는 기술적 지표를 자동으로 표시하는 도구입니다.
          투자 판단 및 손익에 대한 책임은 이용자 본인에게 있으며, 이는 투자 권유가 아닙니다.
          데이터는 Yahoo Finance 제공이며 15분 지연될 수 있습니다.
        </p>
      </div>

      <style jsx global>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }
      `}</style>
    </main>
  )
}
