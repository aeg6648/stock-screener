'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const TABS = [
  { href: '/', label: '실시간 스크리너' },
  { href: '/backtest', label: '백테스트' },
]

export function Nav() {
  const pathname = usePathname()
  return (
    <nav className="flex gap-1 mb-6">
      {TABS.map(t => {
        const active = pathname === t.href
        return (
          <Link
            key={t.href}
            href={t.href}
            className="px-4 py-1.5 rounded text-sm font-semibold tracking-wide transition-colors"
            style={{
              background: active ? '#00e676' : 'transparent',
              color: active ? '#000' : '#666',
              border: `1px solid ${active ? '#00e676' : '#222'}`,
            }}
          >
            {t.label}
          </Link>
        )
      })}
    </nav>
  )
}
