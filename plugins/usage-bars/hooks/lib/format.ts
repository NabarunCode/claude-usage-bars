// Numbers, spans and clock times as the card writes them. Pure functions.

export const fmtTokens = (n: number) =>
  n >= 1_000_000 ? `${+(n / 1_000_000).toFixed(1)}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : `${Math.max(0, Math.round(n))}`

export const fmtDuration = (ms: number) => {
  const m = Math.max(0, Math.floor(ms / 60000))
  return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${m % 60}m`
}

export const fmtSeconds = (s: number) => (s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`)

/** Like fmtDuration, but whole days for long spans (weekly forecasts). */
export const fmtSpan = (ms: number) => {
  const h = Math.round(ms / 3600_000)
  return h >= 48 ? `${Math.floor(h / 24)}d` : h >= 24 ? `1d ${h - 24}h` : fmtDuration(ms)
}

/** A short wait: "3m", "45s", "<1m" never shown as "0m". */
export const fmtCountdown = (ms: number) => {
  if (ms <= 0) return '0s'
  if (ms < 60_000) return `${Math.ceil(ms / 1000)}s`
  return fmtDuration(ms)
}

export const fmtUsd = (usd: number) => (usd >= 100 ? `$${Math.round(usd)}` : `$${usd.toFixed(2)}`)

export const pct = (p: number) => `${Math.round(p)}%`

/** Share of a limit for one reply: "<1%" for a sliver, never "0%" for something. */
export const pctSmall = (p: number) => (p > 0 && p < 1 ? '<1%' : pct(p))

export type ClockStyle = 'auto' | '12h' | '24h'

const hour12For = (style: ClockStyle): boolean | undefined => (style === '12h' ? true : style === '24h' ? false : undefined)

const pad = (n: number) => `${n}`.padStart(2, '0')

/** "3:10 PM" or "15:10", in the person's locale where the runtime knows it. */
export const fmtClock = (at: number, locale: string, style: ClockStyle) => {
  const d = new Date(at)
  try {
    return d.toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit', hour12: hour12For(style) })
  } catch {
    const h = d.getHours()
    if (style === '24h') return `${pad(h)}:${pad(d.getMinutes())}`
    return `${h % 12 || 12}:${pad(d.getMinutes())} ${h < 12 ? 'AM' : 'PM'}`
  }
}

/** "Sun 9 PM" or "So. 21:00": a weekday and a time for resets days away. */
export const fmtDayTime = (at: number, locale: string, style: ClockStyle) => {
  const d = new Date(at)
  try {
    const day = d.toLocaleDateString(locale, { weekday: 'short' })
    const time = d.toLocaleTimeString(locale, {
      hour: 'numeric',
      minute: d.getMinutes() || style === '24h' ? '2-digit' : undefined,
      hour12: hour12For(style),
    })
    return `${day} ${time}`
  } catch {
    return `${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()]} ${fmtClock(at, 'en-US', style)}`
  }
}

/** "Mon" for a day key (YYYY-MM-DD, local). */
export const fmtWeekday = (dayKey: string, locale: string) => {
  const [y, m, d] = dayKey.split('-').map(Number)
  const at = new Date(y!, (m ?? 1) - 1, d ?? 1, 12)
  try {
    return at.toLocaleDateString(locale, { weekday: 'short' })
  } catch {
    return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][at.getDay()]!
  }
}

/** The local calendar day of a moment, as YYYY-MM-DD. */
export const dayKey = (at: number) => {
  const d = new Date(at)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
