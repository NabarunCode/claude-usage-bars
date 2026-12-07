// The arithmetic behind the card: pace, forecasts, runway and shares.
// Pure functions of plain data, so the tests can hold them to account.

export const MINUTE = 60_000
export const HOUR = 60 * MINUTE
export const DAY = 24 * HOUR

export const WINDOW_MS: Record<string, number> = { five_hour: 5 * HOUR, seven_day: 7 * DAY }

/** How far back the "recent rate" looks, and the shortest span it trusts. */
const RECENT: Record<string, { lookback: number; minSpan: number }> = {
  five_hour: { lookback: 45 * MINUTE, minSpan: 10 * MINUTE },
  seven_day: { lookback: DAY, minSpan: 3 * HOUR },
}

/**
 * Whether two reset times name the same window. The reported time can wobble
 * by seconds from one response to the next; a new window moves it by hours.
 */
export const sameWindow = (a: number | undefined, b: number | undefined) =>
  a === undefined || b === undefined ? a === b : Math.abs(a - b) < 10 * MINUTE

/** How far through its window the clock is, 0 to 100: the pace mark. */
export const paceOf = (kind: string, resetsAt: number | undefined, now: number) => {
  const len = WINDOW_MS[kind]
  if (!len || resetsAt === undefined || !Number.isFinite(resetsAt)) return undefined
  return Math.max(0, Math.min(100, 100 * (1 - (resetsAt - now) / len)))
}

/** One reading of the account's limits, kept across sessions. */
export type Sample = {
  t: number
  /** 5-hour percent and its reset time. */
  f?: number
  fr?: number
  /** Weekly percent and its reset time. */
  w?: number
  wr?: number
}

const pick = (s: Sample, kind: string) =>
  kind === 'five_hour' ? { p: s.f, r: s.fr } : kind === 'seven_day' ? { p: s.w, r: s.wr } : { p: undefined, r: undefined }

/**
 * Points per millisecond over the recent past of this window (45 minutes for
 * the 5-hour limit, a day for the weekly one); undefined while too little of
 * it has been seen to trust.
 */
export const recentRate = (samples: readonly Sample[], kind: string, resetsAt: number | undefined, used: number, now: number) => {
  const cfg = RECENT[kind]
  if (!cfg) return undefined
  let first: { t: number; p: number } | undefined
  for (const s of samples) {
    const { p, r } = pick(s, kind)
    if (p === undefined || s.t < now - cfg.lookback || s.t > now || !sameWindow(r, resetsAt)) continue
    if (!first || s.t < first.t) first = { t: s.t, p }
  }
  if (!first || now - first.t < cfg.minSpan) return undefined
  return Math.max(0, (used - first.p) / (now - first.t))
}

/** Points per millisecond averaged over the window so far. */
export const windowRate = (kind: string, used: number, pace: number | undefined) => {
  const len = WINDOW_MS[kind]
  // Too early in the window for a rate worth quoting.
  if (!len || pace === undefined || pace < 5 || used <= 0) return undefined
  return used / ((pace / 100) * len)
}

export type VerdictKey = 'under' | 'on' | 'ahead' | 'full' | 'reached'

export type Forecast = {
  pace?: number
  /** Time until the limit is used up at the rate used, if it ever is. */
  msToFull?: number
  /** Which rate the forecast stands on. */
  basis?: 'recent' | 'window'
  /** True when it runs out before it resets. */
  runsOut: boolean
  verdict?: { key: VerdictKey; tone?: 'warning' | 'error' }
}

export const forecast = (
  kind: string,
  used: number,
  resetsAt: number | undefined,
  now: number,
  samples: readonly Sample[],
): Forecast => forecastWith(kind, used, resetsAt, now, recentRate(samples, kind, resetsAt, used, now))

/** As `forecast`, with the recent rate already worked out (undefined: none). */
export const forecastWith = (
  kind: string,
  used: number,
  resetsAt: number | undefined,
  now: number,
  recent: number | undefined,
): Forecast => {
  const pace = paceOf(kind, resetsAt, now)
  // Past its reset the figure is old news until the next response brings a new one.
  if (resetsAt !== undefined && resetsAt <= now) return { pace: undefined, runsOut: false }
  if (used >= 100) return { pace, runsOut: true, msToFull: 0, verdict: { key: 'reached', tone: 'error' } }
  const rate = recent ?? windowRate(kind, used, pace)
  const basis = recent !== undefined ? 'recent' : rate !== undefined ? 'window' : undefined
  const msToFull = rate !== undefined && rate > 0 ? (100 - used) / rate : undefined
  const msLeft = resetsAt === undefined ? undefined : resetsAt - now
  const runsOut = msToFull !== undefined && msLeft !== undefined && msLeft > 0 && msToFull < msLeft
  if (runsOut) return { pace, msToFull, basis, runsOut, verdict: { key: 'full', tone: 'warning' } }
  if (pace === undefined) return { pace, msToFull, basis, runsOut }
  const gap = used - pace
  const verdict =
    gap < -10 ? { key: 'under' as const } : gap <= 10 ? { key: 'on' as const } : { key: 'ahead' as const, tone: 'warning' as const }
  return { pace, msToFull, basis, runsOut, verdict }
}

/** Where the context stands against the point auto-summary starts. */
export type ContextInfo = {
  percent: number
  tokens: number
  window: number
  /** Tokens at which auto-summary starts; undefined when it is off or unknown. */
  compactAt?: number
  /** Where that point sits on the bar, 0 to 100. */
  compactPercent?: number
  /** Tokens left before it. */
  toCompact?: number
  /** How full, measured against that point (or the window when there is none), 0 to 100+. */
  fill: number
}

export const contextInfo = (tokens: number | undefined, window: number, percent: number | undefined, compactAt: number | undefined): ContextInfo => {
  const t = tokens ?? ((percent ?? 0) / 100) * window
  const p = percent ?? (window > 0 ? (100 * t) / window : 0)
  if (compactAt === undefined || compactAt <= 0 || compactAt > window) return { percent: p, tokens: t, window, fill: p }
  return {
    percent: p,
    tokens: t,
    window,
    compactAt,
    compactPercent: (100 * compactAt) / window,
    toCompact: Math.max(0, compactAt - t),
    fill: (100 * t) / compactAt,
  }
}

export type LimitView = { kind: string; percentUsed: number; resetsAt?: number; forecast: Forecast }

export type Runway =
  | { type: 'reached'; kind: string; resetsAt?: number }
  /** `replies` is set when the conversation is also a reply or two from auto-summary: both are shown, that first. */
  | { type: 'limit'; kind: string; ms: number; resetsAt?: number; replies?: number }
  | { type: 'context'; replies: number }
  /** Nearly used up, though no forecast says when (a spend limit, an idle spell). */
  | { type: 'high'; kind: string; percent: number }
  | { type: 'plenty' }
  /** A limit is in use but too few readings have come to forecast it: no promise either way. */
  | { type: 'early'; kind: string }
  | { type: 'none' }

/** Replies to auto-summary at or under which it shares the headline with a limit forecast. */
export const IMMINENT_REPLIES = 2

/**
 * The one line on top: which limit, if any, stops the work first and when.
 * `avgGrowth` is the context the last few replies added each, in tokens.
 */
export const runwayOf = (limits: readonly LimitView[], ctx: ContextInfo, avgGrowth: number | undefined, alertAt = 80): Runway => {
  const reached = limits.filter(l => l.percentUsed >= 100)
  if (reached.length > 0) {
    // When several are used up, work comes back only when the last of them
    // resets; one with no known reset time counts as the last.
    const end = (l: LimitView) => l.resetsAt ?? Infinity
    const last = reached.reduce((a, b) => (end(b) > end(a) ? b : a))
    return { type: 'reached', kind: last.kind, resetsAt: last.resetsAt }
  }
  const replies =
    ctx.toCompact !== undefined && avgGrowth !== undefined && avgGrowth > 500 ? Math.max(1, Math.floor(ctx.toCompact / avgGrowth)) : undefined
  const out = limits
    .filter(l => l.forecast.runsOut && l.forecast.msToFull !== undefined)
    .sort((a, b) => a.forecast.msToFull! - b.forecast.msToFull!)[0]
  if (out) {
    // A limit an hour or more away must not hide a summary one reply away:
    // the two can't be put on one clock, so an imminent summary is named too.
    const r: Runway = { type: 'limit', kind: out.kind, ms: out.forecast.msToFull!, resetsAt: out.resetsAt }
    return replies !== undefined && replies <= IMMINENT_REPLIES ? { ...r, replies } : r
  }
  if (replies !== undefined && replies <= 5) return { type: 'context', replies }
  // "Plenty" only when every limit is under the alert level and on or under pace.
  const high = limits
    .filter(l => l.percentUsed >= Math.min(alertAt > 0 ? alertAt : 90, 90) || l.forecast.verdict?.key === 'ahead')
    .sort((a, b) => b.percentUsed - a.percentUsed)[0]
  if (high) return { type: 'high', kind: high.kind, percent: high.percentUsed }
  // "Plenty" is a forecast: say it only when every timed limit in use has one.
  const unforecast = limits.find(l => WINDOW_MS[l.kind] !== undefined && l.percentUsed > 0 && l.forecast.basis === undefined)
  if (unforecast) return { type: 'early', kind: unforecast.kind }
  return limits.length > 0 ? { type: 'plenty' } : { type: 'none' }
}

/**
 * Points of the 5-hour limit one reply used: the change in the account's
 * figure over the reply, shared by cost with any other session that ran at
 * the same time, since that figure counts every session of the account.
 * An estimate: use elsewhere (claude.ai, another computer) moves the same figure.
 */
export const replyShare = (args: {
  start?: number
  end?: number
  startReset?: number
  endReset?: number
  ownUsd?: number
  othersUsd: number
}) => {
  const { start, end, startReset, endReset, ownUsd, othersUsd } = args
  // With no reading at the start (a session's first response brings the
  // first one) there is nothing to subtract: claim nothing rather than the
  // whole account's figure.
  if (end === undefined || start === undefined) return undefined
  const delta = sameWindow(startReset, endReset) ? Math.max(0, end - start) : Math.max(0, end)
  if (othersUsd <= 0) return delta
  // Others ran meanwhile and this reply's cost is unknown: no fair split.
  if (ownUsd === undefined) return undefined
  const all = ownUsd + othersUsd
  return all > 0 ? (delta * ownUsd) / all : delta
}

/**
 * A reply of a session, kept so overlapping replies can share the figure.
 * `open` marks one still running: its cost isn't known yet.
 */
export type Spend = { sid: string; start: number; end: number; usd: number; open?: boolean }

/** How long a running reply is believed before it counts as abandoned (a closed window, a crash). */
export const OPEN_TRUST_MS = 2 * HOUR

/**
 * Whether another session had a reply still running when this one ended at
 * `end`. Its cost is unknown, so the account's change can't be split: the
 * first to finish would claim the other's points too.
 */
export const overlapsRunning = (log: readonly Spend[], sid: string, end: number) =>
  log.some(s => s.open === true && s.sid !== sid && s.start < end && s.start > end - OPEN_TRUST_MS)

/** What other sessions spent in finished replies that overlapped [start, end]. */
export const othersSpend = (log: readonly Spend[], sid: string, start: number, end: number) =>
  log.filter(s => !s.open && s.sid !== sid && s.end > start && s.start < end).reduce((sum, s) => {
    const overlap = Math.min(end, s.end) - Math.max(start, s.start)
    const len = Math.max(1, s.end - s.start)
    return sum + s.usd * Math.max(0, Math.min(1, overlap / len))
  }, 0)

/** Adds a reading to the history: at most one every two minutes unless something moved. */
export const addSample = (samples: readonly Sample[], reading: Sample): Sample[] => {
  const last = samples[samples.length - 1]
  // Usage never falls within a window. A lower figure is an idle session
  // repeating its last response's reading: keep the higher one.
  const s: Sample = { ...reading }
  if (last) {
    if (s.f !== undefined && last.f !== undefined && sameWindow(s.fr, last.fr)) s.f = Math.max(s.f, last.f)
    if (s.w !== undefined && last.w !== undefined && sameWindow(s.wr, last.wr)) s.w = Math.max(s.w, last.w)
  }
  const keep = samples.filter(x => x.t > s.t - 8 * DAY)
  if (
    last &&
    s.t - last.t < 2 * MINUTE &&
    Math.abs((s.f ?? 0) - (last.f ?? 0)) < 1 &&
    Math.abs((s.w ?? 0) - (last.w ?? 0)) < 1 &&
    sameWindow(s.fr, last.fr) &&
    sameWindow(s.wr, last.wr)
  )
    return keep
  return [...keep, s].slice(-4000)
}

/** Weekly-limit points used on each local day, from the history of readings. */
export const weeklyByDay = (samples: readonly Sample[], dayOf: (t: number) => string) => {
  const out: Record<string, number> = {}
  let prev: Sample | undefined
  for (const s of samples) {
    if (s.w === undefined) continue
    if (prev && prev.w !== undefined) {
      const d = sameWindow(prev.wr, s.wr) ? Math.max(0, s.w - prev.w) : (s.wr ?? 0) > (prev.wr ?? 0) ? s.w : 0
      if (d > 0) out[dayOf(s.t)] = (out[dayOf(s.t)] ?? 0) + d
    }
    prev = s
  }
  return out
}

/** The window that has just ended, if a new reading starts a later one. */
export const rolledOver = (prev: Sample | undefined, kind: string, resetsAt: number | undefined) => {
  if (!prev || resetsAt === undefined) return undefined
  const { p, r } = pick(prev, kind)
  if (p === undefined || r === undefined || sameWindow(r, resetsAt) || resetsAt < r) return undefined
  return { endedAt: r, lastPercent: p }
}
