import type { Signal, ORBResult } from '@/types'

const SIGNAL_LABELS: Record<Signal, string> = {
  ORB_UP:   '🟢 ORB 상향 돌파',
  ORB_DOWN: '🔴 ORB 하향 돌파',
  VWAP_UP:  '🟡 VWAP 상단 이탈',
  VWAP_DOWN:'🟠 VWAP 하단 이탈',
  NORMAL:   '⚪ 정상',
}

export function formatAlert(
  symbol: string,
  signal: Signal,
  price: number,
  vwap: number,
  orb: ORBResult,
): string {
  const now = new Date().toLocaleTimeString('ko-KR', { timeZone: 'America/New_York' })
  return [
    `<b>${SIGNAL_LABELS[signal]}</b>`,
    `종목: <code>${symbol}</code>`,
    `현재가: <b>$${price.toFixed(2)}</b>`,
    `VWAP: $${vwap.toFixed(2)}`,
    `ORB: $${orb.low.toFixed(2)} ~ $${orb.high.toFixed(2)}`,
    `시간(ET): ${now}`,
  ].join('\n')
}

export async function sendTelegram(text: string): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN
  const chatId = process.env.TELEGRAM_CHAT_ID
  if (!token || !chatId) return

  await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML' }),
  })
}
