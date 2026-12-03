// The plugin's work outside drawing: readings, alerts, timers and history.
// Each function takes `$` as its first argument; the module's own variables
// hold what a reload may drop (timers, cached readings), and start over then.

import { atom, read, update } from 'claude-code'
import type { EngineInterface, Timer } from 'claude-code'

import type { AlertState, LastReply, LimitReading, ReplyMark, ResetAlarm, Snapshot } from '../types'
import { dayKey, fmtClock, fmtCountdown, fmtDayTime, fmtSpan, fmtTokens } from './lib/format'
import { localeTag, pickLanguage, stringsFor } from './lib/i18n'
import type { Strings } from './lib/i18n'
import { addSample, contextInfo, forecastWith, othersSpend, overlapsRunning, recentRate, replyShare, rolledOver, sameWindow } from './lib/pace'
import type { ContextInfo, Sample } from './lib/pace'
import { mutate, read as readStore, trimDays } from './lib/store'

export const PANE_ID = 'usage-week'

// State the card draws from. A file that reads one declares it itself, so the
// scan can see its plugin and key.
const SHAPE = 'v2'
const snap = atom({ plugin: 'usage-bars', key: 'snap' } as const, null, { shape: SHAPE })
const sessionPts = atom({ plugin: 'usage-bars', key: 'sessionPts' } as const, null, { shape: SHAPE })
const warnedAt = atom({ plugin: 'usage-bars', key: 'warnedAt' } as const, 0)
const lastReply = atom({ plugin: 'usage-bars', key: 'lastReply' } as const, null, { shape: SHAPE })
const replies = atom({ plugin: 'usage-bars', key: 'replies' } as const, [], { shape: SHAPE })
const growth = atom({ plugin: 'usage-bars', key: 'growth' } as const, [], { shape: SHAPE })
const alarm = atom({ plugin: 'usage-bars', key: 'alarm' } as const, null, { shape: SHAPE })
const tick = atom({ plugin: 'usage-bars', key: 'tick' } as const, 0)
const expandWhileWorking = atom({ plugin: 'usage-bars', key: 'expandWhileWorking' } as const, false)
const sharePartial = atom({ plugin: 'usage-bars', key: 'sharePartial' } as const, false)

/** The person's settings, from the manifest's userConfig. */
export type Settings = {
  density: 'card' | 'line' | 'status'
  clock: 'auto' | '12h' | '24h'
  language: string
  alertAt: number
  limitAlerts: boolean
  showCost: boolean
  cacheWarning: boolean
  sound: boolean
}

export const settingsFrom = (o: Readonly<Record<string, unknown>>): Settings => ({
  density: o.density === 'line' || o.density === 'status' ? o.density : 'card',
  clock: o.clock === '12h' || o.clock === '24h' ? o.clock : 'auto',
  language: typeof o.language === 'string' ? o.language : 'auto',
  alertAt: typeof o.alertAt === 'number' && o.alertAt >= 0 && o.alertAt <= 100 ? o.alertAt : 80,
  limitAlerts: o.limitAlerts !== false,
  showCost: o.showCost !== false,
  cacheWarning: o.cacheWarning !== false,
  sound: o.sound === true,
})

/** What a drawing needs to word and time things. */
export type Ctx = {
  settings: Settings
  t: Strings
  locale: string
  /** The name of a limit inside a sentence. */
  nameOf: (kind: string) => string
  /** The title of a limit, as its column heads it. */
  titleOf: (kind: string) => string
  clockAt: (at: number) => string
  dayTimeAt: (at: number) => string
  /** "2h 5m left" or "resets Sun 9 PM" for a limit's caption. */
  resetCaption: (resetsAt: number | undefined, now: number, weekly: boolean) => string
  /** The same reset in the fewest characters, "↻ 2h 5m" or "↻ Sun 9 PM", for a narrow column. */
  resetShort: (resetsAt: number | undefined, now: number, weekly: boolean) => string
}

const R = {
  settings: settingsFrom({}),
  t: stringsFor('en'),
  locale: 'en-US',
  ticker: undefined as Timer | undefined,
  cacheTimer: undefined as Timer | undefined,
  alarmTimer: undefined as Timer | undefined,
  working: false,
  samples: [] as Sample[],
  samplesReadAt: 0,
  compactAt: undefined as number | undefined,
  compactKnown: false,
  measures: 0,
  replyStart: null as { at: number; usd?: number; five?: number; fiveResets?: number; tokens?: number } | null,
}

export const configure = (options: Readonly<Record<string, unknown>>) => {
  R.settings = settingsFrom(options)
  R.t = stringsFor(pickLanguage(R.settings.language, undefined))
  R.locale = localeTag(pickLanguage(R.settings.language, undefined), undefined)
}

export const settings = () => R.settings

const nameOf = (kind: string) =>
  kind === 'five_hour' ? R.t.the5h : kind === 'seven_day' ? R.t.theWeek : kind === 'spend_limit' ? R.t.theSpend : kind
const titleOf = (kind: string) =>
  kind === 'five_hour' ? R.t.fiveHour : kind === 'seven_day' ? R.t.weekly : kind === 'spend_limit' ? R.t.spend : kind
const clockAt = (at: number) => fmtClock(at, R.locale, R.settings.clock)
const dayTimeAt = (at: number) => fmtDayTime(at, R.locale, R.settings.clock)
const resetCaption = (resetsAt: number | undefined, now: number, weekly: boolean) => {
  if (resetsAt === undefined || !Number.isFinite(resetsAt)) return R.t.resetUnknown
  const left = resetsAt - now
  if (!weekly || left < 24 * 3600_000) return R.t.left(fmtSpan(Math.max(0, left)))
  return R.t.resets(dayTimeAt(resetsAt))
}

const resetShort = (resetsAt: number | undefined, now: number, weekly: boolean) => {
  if (resetsAt === undefined || !Number.isFinite(resetsAt)) return R.t.resetUnknown
  const left = resetsAt - now
  return R.t.resetShort(!weekly || left < 24 * 3600_000 ? fmtSpan(Math.max(0, left)) : dayTimeAt(resetsAt))
}

export const ctx = (): Ctx => ({ settings: R.settings, t: R.t, locale: R.locale, nameOf, titleOf, clockAt, dayTimeAt, resetCaption, resetShort })

async function playChime($: EngineInterface) {
  if (R.settings.sound) await $.audio.play({ asset: 'sounds/chime.wav' }, { gain: 0.6 }).catch(() => undefined)
}

async function fireAlarm($: EngineInterface, a: ResetAlarm, viaClient: boolean) {
  const current = await read($, alarm)
  if (!current || current.at !== a.at) return
  await update($, alarm, () => null)
  if (!viaClient) await $.ui.notify(R.t.notifyBody(nameOf(a.kind)), { title: R.t.notifyTitle, key: 'reset' }).catch(() => undefined)
  await playChime($)
}

async function scheduleAlarm($: EngineInterface, a: ResetAlarm) {
  R.alarmTimer?.cancel()
  const now = await $.clock.now()
  const wait = a.at - now
  // A desktop or phone client can raise it on time even with this session asleep.
  const surfaces = await $.session.surfaces().catch(() => [])
  const viaClient = surfaces.some(s => s !== 'terminal') && wait > 0 && wait < 7 * 24 * 3600_000
  if (viaClient) {
    await $.ui.notify(R.t.notifyBody(nameOf(a.kind)), { title: R.t.notifyTitle, key: 'reset', at: a.at }).catch(() => undefined)
  }
  R.alarmTimer = $.clock.after(Math.max(1000, wait + 5000), () => void fireAlarm($, a, viaClient))
}

export async function armAlarm($: EngineInterface, kind: string, at: number) {
  const a = { kind, at }
  await update($, alarm, () => a)
  await scheduleAlarm($, a)
  toast($, R.t.toastNotifySet(clockAt(at)))
}

export async function cancelAlarm($: EngineInterface) {
  R.alarmTimer?.cancel()
  R.alarmTimer = undefined
  await update($, alarm, () => null)
  await $.ui.cancelNotify('reset').catch(() => undefined)
  toast($, R.t.toastNotifyOff)
}

export async function openPane($: EngineInterface) {
  await $.ui.open({ id: PANE_ID, title: R.t.paneTitle, focus: true, closeOnEscape: true })
}

/** Puts a command in the prompt box and says so, since nothing runs until Enter. */
export async function fillPrompt($: EngineInterface, text: string) {
  const ok = await $.prompt.fill({ text }).then(() => true, () => false)
  if (ok) toast($, R.t.filled(text))
}

/** Compacts the conversation straight away; where that is refused, fills in /compact instead. */
export async function compactNow($: EngineInterface) {
  toast($, R.t.compacting)
  const r = await $.session.compact().catch(() => undefined)
  if (r === undefined) return fillPrompt($, '/compact')
  if (r.skip !== undefined) return toast($, R.t.compactSkipped(r.skip))
  toast($, r.tokensBefore !== undefined && r.tokensAfter !== undefined ? R.t.compacted(fmtTokens(r.tokensBefore), fmtTokens(r.tokensAfter)) : R.t.compactedPlain)
  await refresh($)
}

export async function toggleExpanded($: EngineInterface, to: boolean) {
  await update($, expandWhileWorking, () => to)
}

// Warn once per level as the context nears the point it gets summarized.
async function warnContext($: EngineInterface, info: ContextInfo) {
  const { t } = R
  const shown = await read($, warnedAt)
  const hasPoint = info.compactAt !== undefined
  const levels = hasPoint ? [85, 95] : [80, 90]
  // Back well under the first level (after a summary or /clear): arm the warnings again.
  if (info.fill < levels[0]! - 15) {
    if (shown !== 0) await update($, warnedAt, () => 0)
    return
  }
  const due = levels.filter(l => info.fill >= l && l > shown).pop()
  if (due === undefined) return
  await update($, warnedAt, () => due)
  const p = Math.round(info.percent)
  if (!hasPoint) toast($, t.toastContextFull(p))
  else if (due === levels[0]) toast($, t.toastContext(p, fmtTokens(info.toCompact ?? 0)))
  else toast($, t.toastContextSoon(p, fmtTokens(info.toCompact ?? 0)))
}

// Toasts for the plan limits: at the alert level, at 95%, when used up, and
// once a window when the forecast says it runs out before it resets. What has
// been said is kept in the shared store, so a second window, a restart or
// tomorrow's session does not say it again.
async function warnLimits($: EngineInterface, limits: LimitReading[], rates: Record<string, number>, now: number) {
  const { t } = R
  const toasts: string[] = []
  await mutate($, 'alerts', {}, held => {
    toasts.length = 0
    const next: Record<string, AlertState> = { ...held }
    for (const l of limits) {
      if (l.kind !== 'five_hour' && l.kind !== 'seven_day' && l.kind !== 'spend_limit') continue
      if (l.resetsAt !== undefined && l.resetsAt <= now) continue
      let a = next[l.kind] ?? { resetsAt: l.resetsAt, level: 0, forecast: false }
      if (!sameWindow(a.resetsAt, l.resetsAt)) a = { resetsAt: l.resetsAt, level: 0, forecast: false }
      // Below the alert level again (a new spend period with no reset time): arm it again.
      if (l.resetsAt === undefined && l.percentUsed < (R.settings.alertAt || 95) - 15) a = { ...a, level: 0 }
      const levels = [R.settings.alertAt, 95, 100].filter(v => v > 0)
      const due = levels.filter(v => l.percentUsed >= v && v > a.level).pop()
      if (due !== undefined) {
        a = { ...a, level: due }
        const at = l.resetsAt === undefined ? undefined : l.kind === 'seven_day' ? dayTimeAt(l.resetsAt) : clockAt(l.resetsAt)
        toasts.push(
          due >= 100
            ? at === undefined
              ? t.toastReachedNoReset(nameOf(l.kind))
              : t.toastReached(nameOf(l.kind), at)
            : at === undefined
              ? t.toastLimitNoReset(nameOf(l.kind), Math.round(l.percentUsed))
              : t.toastLimit(nameOf(l.kind), Math.round(l.percentUsed), at),
        )
      }
      if (!a.forecast && l.percentUsed >= 40 && l.percentUsed < 100 && l.kind !== 'spend_limit') {
        const f = forecastWith(l.kind, l.percentUsed, l.resetsAt, now, rates[l.kind])
        if (f.runsOut && f.msToFull !== undefined) {
          a = { ...a, forecast: true }
          if (due === undefined) toasts.push(t.toastForecast(nameOf(l.kind), fmtSpan(f.msToFull)))
        }
      }
      next[l.kind] = a
    }
    return JSON.stringify(next) === JSON.stringify(held) ? undefined : next
  })
  // One toast, so a terminal (one line at a time) shows every alert. Still
  // recorded with alerts off, so turning them on does not replay old ones.
  if (toasts.length > 0 && R.settings.limitAlerts) toast($, toasts.join(' '))
}

/** A toast long enough to read: 8 seconds, more for a long one. */
function toast($: EngineInterface, text: string) {
  $.ui.toast(text, { timeoutMs: Math.max(8000, text.length * 90) })
}

async function cacheToast($: EngineInterface, expiresAt: number) {
  const s = await read($, snap)
  if (R.working || !s?.cache?.isWarm || s.cache.expiresAt !== expiresAt) return
  const left = Math.max(1, Math.round((expiresAt - (await $.clock.now())) / 1000))
  toast($, R.t.toastCache(left, fmtTokens(s.cache.recacheTokens ?? 0)))
}

async function armCacheToast($: EngineInterface, cache: Snapshot['cache']) {
  R.cacheTimer?.cancel()
  R.cacheTimer = undefined
  if (!R.settings.cacheWarning || !cache?.isWarm || cache.expiresAt === undefined) return
  // Not worth a word for a small prompt: re-reading it costs little.
  if ((cache.recacheTokens ?? 0) < 20_000) return
  const now = await $.clock.now()
  const wait = cache.expiresAt - 30_000 - now
  if (wait <= 0) return
  const expiresAt = cache.expiresAt
  R.cacheTimer = $.clock.after(wait, () => void cacheToast($, expiresAt))
}

// A new window began after a busy one: say so once across every open session.
async function greet($: EngineInterface, kind: string, resetsAt: number, lastPercent: number) {
  if (lastPercent < 50) return
  let claimed = false
  await mutate($, 'greeted', {}, g => {
    if ((g[kind] ?? 0) >= resetsAt - 10 * 60_000) return undefined
    claimed = true
    return { ...g, [kind]: resetsAt }
  })
  if (claimed) toast($, R.t.toastFresh(nameOf(kind)))
}

// The compact line for people who keep the card hidden.
export const statusText = (s: Snapshot, now: number) => {
  const { t } = R
  const parts = [`${t.context} ${Math.round(s.contextPercent ?? 0)}%`]
  for (const l of s.limits) {
    const f = forecastWith(l.kind, l.percentUsed, l.resetsAt, now, s.rates[l.kind])
    const label = l.kind === 'five_hour' ? t.short5h : l.kind === 'seven_day' ? t.shortWeek : t.spend
    const extra =
      f.verdict?.key === 'full' && f.msToFull !== undefined
        ? ` (${t.fullIn(fmtSpan(f.msToFull))})`
        : f.verdict?.key === 'reached'
          ? ` (${t.limitReached})`
          : ''
    parts.push(`${label} ${Math.round(l.percentUsed)}%${extra}`)
  }
  if (s.cache?.isWarm && s.cache.expiresAt !== undefined && s.cache.expiresAt > now) {
    parts.push(t.cacheWarm(fmtCountdown(s.cache.expiresAt - now)))
  }
  return parts.join(' · ')
}

export async function refresh($: EngineInterface) {
  const now = await $.clock.now()
  // A reload of the plugin stops its timers; only a new session starts them,
  // so pick them up again here.
  if (!R.ticker) R.ticker = $.clock.every(30_000, () => void bump($))
  if (!R.alarmTimer) {
    const a = await read($, alarm)
    if (a && a.at > now) await scheduleAlarm($, a)
  }
  const u = await $.session.usage()

  // Where auto-summary starts. A local estimate that sends nothing, taken at
  // the start and now and then, since it moves only with the model.
  if (!R.compactKnown || R.measures % 25 === 0) {
    try {
      const b = (await $.session.usage({ breakdown: 'summary' })).context.breakdown
      if (b) {
        R.compactAt = b.isAutoCompactEnabled ? b.autoCompactThreshold : undefined
        R.compactKnown = true
      }
    } catch {
      R.compactKnown = true
    }
  }
  R.measures++

  const limits: LimitReading[] = u.rateLimits.map(r => {
    const at = r.resetsAt ? Date.parse(r.resetsAt) : NaN
    return { kind: r.kind, percentUsed: r.percentUsed, resetsAt: Number.isFinite(at) ? at : undefined }
  })
  const five = limits.find(l => l.kind === 'five_hour')
  const week = limits.find(l => l.kind === 'seven_day')

  // The account's readings, shared by every session, for recent rates and history.
  if (now - R.samplesReadAt >= 60_000 || R.samples.length === 0) {
    R.samples = await readStore($, 'samples', [])
    R.samplesReadAt = now
  }
  if (five || week) {
    const reading: Sample = { t: now, f: five?.percentUsed, fr: five?.resetsAt, w: week?.percentUsed, wr: week?.resetsAt }
    const prev = R.samples[R.samples.length - 1]
    for (const l of [five, week]) {
      if (!l || l.resetsAt === undefined) continue
      const ended = rolledOver(prev, l.kind, l.resetsAt)
      if (ended) await greet($, l.kind, l.resetsAt, ended.lastPercent)
    }
    const added = addSample(R.samples, reading)
    if (added[added.length - 1]?.t === reading.t) {
      R.samples = added
      await mutate($, 'samples', [], s => addSample(s, reading))
    }
  }
  const rates: Record<string, number> = {}
  for (const l of [five, week]) {
    if (!l) continue
    const r = recentRate(R.samples, l.kind, l.resetsAt, l.percentUsed, now)
    if (r !== undefined) rates[l.kind] = r
  }

  const info = contextInfo(u.context.tokens, u.context.window, u.context.percent, R.compactAt)
  await warnContext($, info)
  await warnLimits($, limits, rates, now)

  const before = await read($, snap)
  const prev: Record<string, number> = {}
  if (before) {
    prev.ctx = before.contextPercent ?? 0
    for (const l of before.limits) prev[l.kind] = l.percentUsed
  }
  const pc = u.promptCache
  const s: Snapshot = {
    takenAt: now,
    startedAt: u.startedAt,
    contextTokens: u.context.tokens,
    contextWindow: u.context.window,
    contextPercent: info.percent,
    compactAt: R.compactAt,
    limits,
    rates,
    costUsd: u.cost?.usd,
    costIsRough: u.cost?.hasUnknownPrice === true ? true : undefined,
    cache: pc
      ? { isWarm: pc.isWarm, expiresAt: pc.expiresAt, ttlMs: pc.ttl === '1h' ? 3600_000 : 300_000, recacheTokens: pc.recacheTokens }
      : undefined,
    model: await $.session.model().catch(() => undefined),
    prev,
  }
  await update($, snap, () => s)
  if (!R.working) await armCacheToast($, s.cache)

  if (R.settings.density === 'status') $.ui.status(statusText(s, now))
}

export async function onStart($: EngineInterface) {
  const env = (await $.env.get('LC_ALL').catch(() => undefined)) || (await $.env.get('LANG').catch(() => undefined))
  const lang = pickLanguage(R.settings.language, env)
  R.t = stringsFor(lang)
  R.locale = localeTag(lang, env)
  await $.command.register({ name: 'usage-bars', description: R.t.commandDescription }).catch(() => undefined)
  if (R.settings.density !== 'status') $.ui.status(undefined)
  // A reply this session left running before a restart or --resume is over.
  const me = await sessionId($)
  await mutate($, 'spend', [], log => (log.some(x => x.open && x.sid === me) ? log.filter(x => !(x.open && x.sid === me)) : undefined))
  R.ticker?.cancel()
  R.ticker = $.clock.every(30_000, () => void bump($))
  const a = await read($, alarm)
  if (a) {
    if (a.at > (await $.clock.now())) await scheduleAlarm($, a)
    else await update($, alarm, () => null)
  }
  await refresh($)
}

/**
 * This session's id. If the engine can't say, an id of this process's own, so
 * two such sessions are never mistaken for one in the shared spend log.
 */
const fallbackSid = `anon-${Math.random().toString(36).slice(2)}`
async function sessionId($: EngineInterface) {
  return $.session.id().catch(() => fallbackSid)
}

async function bump($: EngineInterface) {
  await update($, tick, n => (n + 1) % 1_000_000)
}

// Figures at the start of a reply, to subtract at its end. A prompt queued
// while a reply runs keeps the first start, so the reply is measured whole.
export async function onSubmit($: EngineInterface) {
  if (!R.replyStart) {
    const u = await $.session.usage()
    const five = u.rateLimits.find(r => r.kind === 'five_hour')
    R.replyStart = {
      at: await $.clock.now(),
      usd: u.cost?.usd,
      five: five?.percentUsed,
      fiveResets: five?.resetsAt ? Date.parse(five.resetsAt) : undefined,
      tokens: u.context.tokens,
    }
    // Say this reply is running, so another session finishing meanwhile
    // doesn't claim its points.
    // If this write fails, other sessions may claim this reply's points: the
    // share stays an estimate. A marker left by a closed or crashed session
    // stops counting after OPEN_TRUST_MS.
    const sid = await sessionId($)
    const at = R.replyStart.at
    await mutate($, 'spend', [], log => [...log.filter(x => !(x.open && x.sid === sid)), { sid, start: at, end: at, usd: 0, open: true }].slice(-500))
  }
  R.working = true
  R.cacheTimer?.cancel()
}

export async function onTurnComplete($: EngineInterface) {
  R.working = false
  // "Show details" is for this reply: the next one starts on the one line again.
  await update($, expandWhileWorking, () => false)
  await refresh($)
  if (!R.replyStart) return
  const start = R.replyStart
  R.replyStart = null
  const now = await $.clock.now()
  const u = await $.session.usage()
  const five = u.rateLimits.find(r => r.kind === 'five_hour')
  const usd = u.cost && start.usd !== undefined ? Math.max(0, u.cost.usd - start.usd) : undefined
  const sid = await sessionId($)

  // Share the account's 5-hour figure with replies other sessions ran meanwhile.
  let others = 0
  let running = false
  let seen = false
  const wrote = await mutate($, 'spend', [], log => {
    seen = true
    others = othersSpend(log, sid, start.at, now)
    running = overlapsRunning(log, sid, now)
    const kept = log.filter(x => x.end > now - 6 * 3600_000 && !(x.open && x.sid === sid))
    return usd === undefined ? kept : [...kept, { sid, start: start.at, end: now, usd }].slice(-500)
  })
  // A reply that overlapped one still running can't be told apart from it:
  // it claims nothing, and the session's share says some replies are left out.
  // Unread log: other sessions can't be ruled out, so no claim either.
  if (wrote === undefined || !seen) running = true
  const pts = five && !running
    ? replyShare({
        start: start.five,
        end: five.percentUsed,
        startReset: start.fiveResets,
        endReset: five.resetsAt ? Date.parse(five.resetsAt) : undefined,
        ownUsd: usd,
        othersUsd: others,
      })
    : undefined
  if (pts !== undefined) await update($, sessionPts, p => (p ?? 0) + pts)
  else if (five && start.five !== undefined) await update($, sharePartial, () => true)

  const r: LastReply = { seconds: Math.round((now - start.at) / 1000), usd, fivePts: pts }
  await update($, lastReply, () => r)
  const mark: ReplyMark = { usd, pts }
  await update($, replies, list => [...list, mark].slice(-12))
  if (u.context.tokens !== undefined && start.tokens !== undefined) {
    const grew = u.context.tokens - start.tokens
    // A reply that shrank the context was a summary: it says nothing of growth.
    if (grew > 0) await update($, growth, g => [...g, grew].slice(-5))
    else if (grew < 0) await update($, growth, () => [])
  }

  // History for the week pane, on this computer only.
  if (usd !== undefined) {
    const day = dayKey(now)
    const hour = new Date(now).getHours()
    await mutate($, 'days', {}, days => {
      const d = days[day] ?? { usd: 0, replies: 0, hours: Array.from({ length: 24 }, () => 0) }
      const hours = [...d.hours]
      hours[hour] = (hours[hour] ?? 0) + usd
      return trimDays({ ...days, [day]: { usd: d.usd + usd, replies: d.replies + 1, hours } })
    })
    const cwd = await $.session.cwd().catch(() => '')
    const folder = cwd.split(/[\\/]/).filter(Boolean).pop() ?? ''
    await mutate($, 'sessions', [], list => {
      const old = list.find(x => x.sid === sid)
      const rec = {
        sid,
        startedAt: old?.startedAt ?? u.startedAt,
        lastAt: now,
        usd: (old?.usd ?? 0) + usd,
        replies: (old?.replies ?? 0) + 1,
        folder,
      }
      return [...list.filter(x => x.sid !== sid), rec].filter(x => x.lastAt > now - 35 * 24 * 3600_000).slice(-80)
    })
  }
}

/**
 * The latest reading. A drawing never takes one itself (drawing may not write
 * state): until the session's first reading lands, the band is left as it is,
 * and the card appears when that reading does.
 */
export async function loadSnap($: EngineInterface): Promise<Snapshot | null> {
  return read($, snap)
}
