// The arithmetic behind the card: forecasts, the context point, sharing the
// 5-hour figure between sessions, and the history the week pane draws.
import { expect, test } from 'claude-code/testing'

import { fmtCountdown, fmtSpan, fmtTokens, fmtUsd, pctSmall } from '../hooks/lib/format'
import { pickLanguage, stringsFor } from '../hooks/lib/i18n'
import {
  addSample,
  contextInfo,
  DAY,
  forecastWith,
  HOUR,
  MINUTE,
  othersSpend,
  recentRate,
  replyShare,
  rolledOver,
  runwayOf,
  weeklyByDay,
} from '../hooks/lib/pace'

const NOW = Date.UTC(2026, 11, 3, 12)

test('numbers read the way the card writes them', async () => {
  expect(fmtTokens(950)).toBe('950')
  expect(fmtTokens(12_400)).toBe('12k')
  expect(fmtTokens(1_250_000)).toBe('1.3M')
  expect(fmtSpan(90 * MINUTE)).toBe('1h 30m')
  expect(fmtSpan(30 * HOUR)).toBe('1d 6h')
  expect(fmtSpan(60 * HOUR)).toBe('2d')
  expect(fmtCountdown(42_000)).toBe('42s')
  expect(fmtCountdown(-5)).toBe('0s')
  expect(fmtUsd(3.456)).toBe('$3.46')
  expect(fmtUsd(123.4)).toBe('$123')
  expect(pctSmall(0.3)).toBe('<1%')
  expect(pctSmall(0)).toBe('0%')
})

test('a limit on track says so, one running hot says when it runs out', async () => {
  // Halfway through the 5 hours.
  const resetsAt = NOW + 2.5 * HOUR
  expect(forecastWith('five_hour', 48, resetsAt, NOW, undefined).verdict?.key).toBe('on')
  expect(forecastWith('five_hour', 20, resetsAt, NOW, undefined).verdict?.key).toBe('under')
  // 90% used at the halfway mark runs out in about 17 minutes.
  const hot = forecastWith('five_hour', 90, resetsAt, NOW, undefined)
  expect(hot.verdict?.key).toBe('full')
  expect(hot.runsOut).toBe(true)
  expect(Math.round(hot.msToFull! / MINUTE)).toBe(17)
  expect(forecastWith('five_hour', 100, resetsAt, NOW, undefined).verdict?.key).toBe('reached')
})

test('the recent rate wins over the window average', async () => {
  const resetsAt = NOW + 4 * HOUR
  // 30 points in the last 30 minutes: a point a minute.
  const samples = [
    { t: NOW - 30 * MINUTE, f: 10, fr: resetsAt },
    { t: NOW, f: 40, fr: resetsAt },
  ]
  const rate = recentRate(samples, 'five_hour', resetsAt, 40, NOW)
  expect(rate).toBeDefined()
  const f = forecastWith('five_hour', 40, resetsAt, NOW, rate)
  expect(f.basis).toBe('recent')
  expect(Math.round(f.msToFull! / MINUTE)).toBe(60)
  expect(f.verdict?.key).toBe('full')
})

test('context fill is measured against where auto-summary starts', async () => {
  const info = contextInfo(120_000, 200_000, 60, 160_000)
  expect(info.compactPercent).toBe(80)
  expect(info.toCompact).toBe(40_000)
  expect(info.fill).toBe(75)
  // Auto-summary off: the window is the limit.
  expect(contextInfo(120_000, 200_000, 60, undefined).fill).toBe(60)
})

test('the headline names the limit that stops the work first', async () => {
  const ctx = contextInfo(150_000, 200_000, 75, 160_000)
  const five = { kind: 'five_hour', percentUsed: 90, resetsAt: NOW + HOUR, forecast: forecastWith('five_hour', 90, NOW + HOUR, NOW, 1 / MINUTE) }
  const week = { kind: 'seven_day', percentUsed: 30, resetsAt: NOW + 3 * DAY, forecast: forecastWith('seven_day', 30, NOW + 3 * DAY, NOW, undefined) }
  expect(runwayOf([five, week], ctx, undefined)).toEqual({ type: 'limit', kind: 'five_hour', ms: 10 * MINUTE, resetsAt: NOW + HOUR })
  // With limits to spare, a context filling fast counts its replies.
  const calm = { ...five, percentUsed: 10, forecast: forecastWith('five_hour', 10, NOW + HOUR, NOW, undefined) }
  expect(runwayOf([calm], ctx, 4_000)).toEqual({ type: 'context', replies: 2 })
  expect(runwayOf([calm], ctx, 200)).toEqual({ type: 'plenty' })
  expect(runwayOf([{ ...five, percentUsed: 100 }], ctx, undefined).type).toBe('reached')
})

test("a reply's 5-hour points are shared with sessions that ran beside it", async () => {
  expect(replyShare({ start: 10, end: 16, startReset: NOW, endReset: NOW, ownUsd: 1, othersUsd: 0 })).toBe(6)
  expect(replyShare({ start: 10, end: 16, startReset: NOW, endReset: NOW, ownUsd: 1, othersUsd: 2 })).toBe(2)
  // A new window began during the reply: count only what the new one shows.
  expect(replyShare({ start: 90, end: 3, startReset: NOW, endReset: NOW + 5 * HOUR, ownUsd: 1, othersUsd: 0 })).toBe(3)
  const log = [
    { sid: 'a', start: NOW - 10 * MINUTE, end: NOW, usd: 1 },
    { sid: 'b', start: NOW - 10 * MINUTE, end: NOW - 5 * MINUTE, usd: 2 },
  ]
  expect(othersSpend(log, 'a', NOW - 7.5 * MINUTE, NOW)).toBe(1)
})

test('readings are kept sparsely, and a new window is noticed', async () => {
  const r = NOW + HOUR
  let s = addSample([], { t: NOW, f: 10, fr: r })
  s = addSample(s, { t: NOW + MINUTE, f: 10.2, fr: r })
  expect(s.length).toBe(1)
  s = addSample(s, { t: NOW + MINUTE, f: 12, fr: r })
  expect(s.length).toBe(2)
  expect(rolledOver(s[1], 'five_hour', r + 5 * HOUR)).toEqual({ endedAt: r, lastPercent: 12 })
  expect(rolledOver(s[1], 'five_hour', r + 2 * MINUTE)).toBeUndefined()
})

test('weekly points add up by day', async () => {
  const wr = NOW + 3 * DAY
  const samples = [
    { t: NOW - DAY, w: 10, wr },
    { t: NOW - DAY + HOUR, w: 14, wr },
    { t: NOW, w: 20, wr },
  ]
  const byDay = weeklyByDay(samples, t => (t < NOW - HOUR ? 'yesterday' : 'today'))
  expect(byDay).toEqual({ yesterday: 4, today: 6 })
})

test('the language follows the setting, then the system locale', async () => {
  expect(pickLanguage('auto', 'de_DE.UTF-8')).toBe('de')
  expect(pickLanguage('fr', 'de_DE.UTF-8')).toBe('fr')
  expect(pickLanguage('auto', 'xx_YY')).toBe('en')
  // A partial translation falls back to English for what it leaves out.
  const de = stringsFor('de')
  const en = stringsFor('en')
  for (const k of Object.keys(en)) expect(typeof (de as Record<string, unknown>)[k]).toBe(typeof (en as Record<string, unknown>)[k])
})
