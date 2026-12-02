import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Baseline, LastReply, Snapshot } from '../types'

const snap = atom({ plugin: 'usage-bars', key: 'snap' } as const, null)
const baseline = atom({ plugin: 'usage-bars', key: 'baseline' } as const, null)
// The highest context warning level already shown (0 = none), so each fires once.
const warnedAt = atom({ plugin: 'usage-bars', key: 'warnedAt' } as const, 0)
const lastReply = atom({ plugin: 'usage-bars', key: 'lastReply' } as const, null)
// While Claude is replying the card folds to one line unless the person opened it.
const expandWhileWorking = atom({ plugin: 'usage-bars', key: 'expandWhileWorking' } as const, false)

const WARNINGS = [
  { at: 80, text: (p: number) => `Context is ${p}% full. Older parts of this conversation get summarized soon: a good moment to wrap up this task or start a new session.` },
  { at: 90, text: (p: number) => `Context is ${p}% full. Summarizing is about to start and some detail from earlier in the conversation may be lost.` },
]

const warnContext = async ($: EngineInterface, percent: number | undefined) => {
  if (percent === undefined) return
  const shown = await read($, warnedAt)
  // Back under the first level (after a summary or /clear): arm the warnings again.
  if (percent < WARNINGS[0]!.at - 10) {
    if (shown !== 0) await update($, warnedAt, () => 0)
    return
  }
  const due = WARNINGS.filter(w => percent >= w.at && w.at > shown).pop()
  if (!due) return
  await update($, warnedAt, () => due.at)
  $.ui.toast(due.text(Math.round(percent)))
}

const fmtTokens = (n: number) =>
  n >= 1_000_000 ? `${+(n / 1_000_000).toFixed(1)}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : `${n}`

const fmtDuration = (ms: number) => {
  const m = Math.max(0, Math.floor(ms / 60000))
  return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${m % 60}m`
}

const fmtSeconds = (s: number) => (s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`)

// Like fmtDuration, but days for long spans (weekly forecasts).
const fmtSpan = (ms: number) => {
  const h = Math.round(ms / 3600_000)
  return h >= 48 ? `${Math.floor(h / 24)}d` : h >= 24 ? `1d ${h - 24}h` : fmtDuration(ms)
}

const fmtReset =(iso: string | undefined, now: number, weekly: boolean) => {
  const at = iso ? Date.parse(iso) : NaN
  if (!Number.isFinite(at)) return 'reset time unknown'
  const left = at - now
  if (!weekly || left < 24 * 3600_000) return `${fmtDuration(left)} left`
  const d = new Date(at)
  const day = d.toLocaleDateString('en-US', { weekday: 'short' })
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: d.getMinutes() ? '2-digit' : undefined })
  return `resets ${day} ${time}`
}

const fillColor = (p: number) => (p >= 90 ? 'error' : p >= 70 ? 'warning' : 'success')
const fillHex = (p: number) => (p >= 90 ? '#e5534b' : p >= 70 ? '#d4a72c' : '#3fb950')

// A thin rounded track with a rounded fill, drawn as an image on graphical surfaces.
const BAR_W = 160
const BAR_H = 6
// The image is taller than the bar so a pace tick can stand above and below it.
const SVG_H = 12
const BAR_Y = (SVG_H - BAR_H) / 2
const svgOpen = `<svg xmlns="http://www.w3.org/2000/svg" width="${BAR_W}" height="${SVG_H}" viewBox="0 0 ${BAR_W} ${SVG_H}">`
const BLANK_SVG = `${svgOpen}</svg>`
const barSvg = (p: number, pace?: number) => {
  const w = p <= 0 ? 0 : Math.max(BAR_H, (BAR_W * p) / 100)
  const r = BAR_H / 2
  // Under 3% the tick would sit on the fill's rounded end and just look like a smudge.
  const tickX = pace === undefined || pace < 3 ? undefined :Math.max(1, Math.min(BAR_W - 1, (BAR_W * pace) / 100))
  return (
    svgOpen +
    `<rect y="${BAR_Y}" width="${BAR_W}" height="${BAR_H}" rx="${r}" fill="#8b8b8b" fill-opacity="0.22"/>` +
    (w > 0 ? `<rect y="${BAR_Y}" width="${w.toFixed(1)}" height="${BAR_H}" rx="${r}" fill="${fillHex(p)}"/>` : '') +
    (tickX === undefined
      ? ''
      : `<rect x="${(tickX - 1).toFixed(1)}" width="2" height="${SVG_H}" rx="1" fill="#6e7681"/>`) +
    `</svg>`
  )
}

// How far through its window the clock is, 0 to 100: the pace mark.
const WINDOW_MS: Record<string, number> = { five_hour: 5 * 3600_000, seven_day: 7 * 24 * 3600_000 }
const paceOf = (kind: string, resetsAt: string | undefined, now: number) => {
  const len = WINDOW_MS[kind]
  const at = resetsAt ? Date.parse(resetsAt) : NaN
  if (!len || !Number.isFinite(at)) return undefined
  return Math.max(0, Math.min(100, 100 * (1 - (at - now) / len)))
}

// A few words on whether usage is running ahead of the clock. When it is, the
// forecast: at the window's average rate so far, when the limit is reached.
// `tone` is the theme colour for the verdict; none keeps it as dim as the rest.
type Note = { text: string; tone?: 'warning' | 'error' }
const paceNote = (kind: string, used: number, pace: number | undefined): Note | undefined => {
  if (used >= 100) return { text: 'limit reached', tone: 'error' }
  if (pace === undefined) return undefined
  const gap = used - pace
  if (gap < -10) return { text: 'under pace' }
  if (gap <= 10) return { text: 'on pace' }
  const len = WINDOW_MS[kind]
  // Too early in the window for a rate worth quoting.
  if (!len || pace < 5 || used <= 0) return { text: 'ahead of pace', tone: 'warning' }
  const elapsed = (pace / 100) * len
  const msToFull = ((100 - used) / used) * elapsed
  return { text: `full in ~${fmtSpan(msToFull)}`, tone: 'warning' }
}

const refresh = async ($: EngineInterface) => {
  const u = await $.session.usage()

  // How much of the 5-hour limit this session itself has used.
  const five = u.rateLimits.find(r => r.kind === 'five_hour')
  let sessionFiveHour: number | undefined
  if (five) {
    const prev = await read($, baseline)
    let b: Baseline
    if (prev === null) {
      b = { resetsAt: five.resetsAt, startPercent: five.percentUsed, lastPercent: five.percentUsed, carried: 0 }
    } else if (prev.resetsAt !== five.resetsAt) {
      // The window rolled over: bank what was used in the old one, start the new one from zero.
      b = {
        resetsAt: five.resetsAt,
        startPercent: 0,
        lastPercent: five.percentUsed,
        carried: prev.carried + Math.max(0, prev.lastPercent - prev.startPercent),
      }
    } else {
      b = { ...prev, lastPercent: five.percentUsed }
    }
    await update($, baseline, () => b)
    sessionFiveHour = b.carried + Math.max(0, b.lastPercent - b.startPercent)
  }

  await warnContext(
    $,
    u.context.percent ?? (u.context.tokens !== undefined ? (100 * u.context.tokens) / u.context.window : undefined),
  )

  const s: Snapshot = {
    sessionFiveHour,
    startedAt: u.startedAt,
    contextTokens: u.context.tokens,
    contextWindow: u.context.window,
    contextPercent: u.context.percent,
    limits: u.rateLimits.map(r => ({ kind: r.kind, percentUsed: r.percentUsed, resetsAt: r.resetsAt })),
    costUsd: u.cost?.usd,
  }
  await update($, snap, () => s)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const result = await next(e)
    await refresh($)
    return result
  })

  on('session.measure', async ($, e, next) => {
    const result = await next(e)
    await refresh($)
    return result
  })

  // Figures at the start of a reply, to subtract at its end. A reload drops it,
  // and that reply simply gets no line.
  let replyStart: { at: number; usd?: number; five?: number; fiveResets?: string } | null = null

  on('prompt.submit', async ($, e, next) => {
    const u = await $.session.usage()
    const five = u.rateLimits.find(r => r.kind === 'five_hour')
    replyStart = { at: await $.clock.now(), usd: u.cost?.usd, five: five?.percentUsed, fiveResets: five?.resetsAt }
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    await refresh($)
    if (replyStart) {
      const start = replyStart
      replyStart = null
      const u = await $.session.usage()
      const five = u.rateLimits.find(r => r.kind === 'five_hour')
      const r: LastReply = {
        seconds: Math.round(((await $.clock.now()) - start.at) / 1000),
        usd: u.cost && start.usd !== undefined ? Math.max(0, u.cost.usd - start.usd) : undefined,
        fivePts:
          five && start.five !== undefined && five.resetsAt === start.fiveResets
            ? Math.max(0, five.percentUsed - start.five)
            : undefined,
      }
      await update($, lastReply, () => r)
    }
    return result
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    // A new chat can draw before any hook has taken a reading: take one now.
    const s = (await read($, snap)) ?? (await refresh($).then(() => read($, snap)))
    if (s === null) return next(e)

    const els = $.ui.resolve(e)
    const { Box, Text } = els
    const Svg = 'Svg' in els ? els.Svg : undefined
    const now = await $.clock.now()

    const pctText = (percent: number) => `${Math.round(percent)}%`

    // The bar sits on a row of its own, so nothing can crowd it.
    // `null` draws an empty spacer the same height, so every column lines up.
    const bar = (percent: number | null, label: string, pace?: number) => {
      const p = percent === null ? null : Math.max(0, Math.min(100, percent))
      if (Svg) {
        const paceAlt = pace === undefined ? '' : `, ${Math.round(pace)}% of the window has passed`
        return (
          <Box width="100%">
            <Svg
              source={p === null ? BLANK_SVG : barSvg(p, pace)}
              alt={p === null ? label : `${label} ${Math.round(p)}% used${paceAlt}`}
              width={BAR_W}
              height={SVG_H}
            />
          </Box>
        )
      }
      // Terminal: a thin line of heavy box-drawing characters, the pace mark a ┃.
      if (p === null) return <Text> </Text>
      const cells = 16
      const filled = p > 0 ? Math.max(1, Math.round((cells * p) / 100)) : 0
      const tick = pace === undefined ? -1 : Math.min(cells - 1, Math.floor((cells * pace) / 100))
      return (
        <Text>
          {Array.from({ length: cells }, (_, i) =>
            i === tick ? (
              <Text color="text">┃</Text>
            ) : (
              <Text color={i < filled ? fillColor(p) : 'inactive'}>━</Text>
            ),
          )}
        </Text>
      )
    }

    // Title left, figure right, bar under both, detail last.
    const cell = (
      key: string,
      title: string,
      value: string,
      percent: number | null,
      sub: string,
      pace?: number,
      note?: Note,
    ) => (
      <Box key={key} flexDirection="column" flexGrow={1} width={0} gap="sm">
        <Box flexDirection="row" justifyContent="space-between" alignItems="flex-end" gap="sm">
          <Text dimColor size="footnote" wrap="truncate-end">{title}</Text>
          <Text weight="semibold" tabular>{value}</Text>
        </Box>
        {bar(percent, title, pace)}
        {note === undefined ? (
          <Text dimColor size="caption" wrap="truncate-end">{sub}</Text>
        ) : (
          // The verdict in its own colour; a plain one stays dim like the rest.
          <Text size="caption" wrap="truncate-end">
            <Text dimColor>{`${sub} · `}</Text>
            {note.tone ? (
              <Text color={note.tone} weight="medium">{note.text}</Text>
            ) : (
              <Text dimColor>{note.text}</Text>
            )}
          </Text>
        )}
      </Box>
    )

    const ctxPct =
      s.contextPercent ?? (s.contextTokens !== undefined ? (100 * s.contextTokens) / s.contextWindow : 0)
    const five = s.limits.find(l => l.kind === 'five_hour')
    const week = s.limits.find(l => l.kind === 'seven_day')

    const cells = [
      cell('ctx', 'Context', pctText(ctxPct), ctxPct, `${fmtTokens(s.contextTokens ?? 0)} of ${fmtTokens(s.contextWindow)} tokens`),
    ]
    for (const [key, title, lim, weekly] of [
      ['5h', '5-hour limit', five, false],
      ['7d', 'Weekly limit', week, true],
    ] as const) {
      if (!lim) continue
      const pace = paceOf(lim.kind, lim.resetsAt, now)
      cells.push(
        cell(
          key,
          title,
          pctText(lim.percentUsed),
          lim.percentUsed,
          fmtReset(lim.resetsAt, now, weekly),
          pace,
          paceNote(lim.kind, lim.percentUsed, pace),
        ),
      )
    }
    // Session: its own share of the 5-hour limit, like the other bars.
    const cost = s.costUsd === undefined ? undefined : `API ≈ $${s.costUsd.toFixed(2)}`
    const used = s.sessionFiveHour
    cells.push(
      cell(
        'session',
        `Session · ${fmtDuration(now - s.startedAt)}`,
        used === undefined ? '' : pctText(used),
        used ?? null,
        used === undefined ? (cost ?? 'no cost figure') : `of 5h${cost ? ` · ${cost}` : ''}`,
      ),
    )

    // A slim line under the columns: what the last finished reply used.
    const last = await read($, lastReply)
    const lastParts = last
      ? [
          last.fivePts !== undefined ? `${last.fivePts < 1 && last.fivePts > 0 ? '<1' : Math.round(last.fivePts)}% of 5h` : undefined,
          last.usd !== undefined ? `≈ $${last.usd.toFixed(2)}` : undefined,
          fmtSeconds(last.seconds),
        ].filter(Boolean)
      : []

    const { Button } = els
    const working = e.props.isWorking
    const expanded = await read($, expandWhileWorking)
    const toggle = (label: string, to: boolean) => (
      <Button key="toggle" plain dimColor label={label} onPress={() => update($, expandWhileWorking, () => to)} />
    )

    // While Claude is replying: one line, the same figures, a way to open it.
    if (working && !expanded) {
      const seg = (key: string, label: string, percent: number, tone?: Note['tone']) => (
        <Text key={key} size="caption">
          <Text dimColor>{`${label} `}</Text>
          <Text weight="semibold" tabular color={percent >= 90 ? 'error' : percent >= 70 ? (tone ?? fillColor(percent)) : undefined}>
            {pctText(percent)}
          </Text>
        </Text>
      )
      const segs = [seg('ctx', 'Context', ctxPct)]
      if (five) segs.push(seg('5h', '5h', five.percentUsed, paceNote(five.kind, five.percentUsed, paceOf(five.kind, five.resetsAt, now))?.tone))
      if (week) segs.push(seg('7d', 'Weekly', week.percentUsed, paceNote(week.kind, week.percentUsed, paceOf(week.kind, week.resetsAt, now))?.tone))
      if (used !== undefined) segs.push(seg('session', 'Session', used))
      segs.push(
        <Text key="time" dimColor size="caption" tabular>{fmtDuration(now - s.startedAt)}</Text>,
      )
      return (
        <Box flexDirection="row" alignItems="center" justifyContent="space-between" gap="md" paddingX="md" paddingY="xs">
          <Box flexDirection="row" alignItems="center" gap="lg">
            {segs}
          </Box>
          {toggle('Show details ▾', true)}
        </Box>
      )
    }

    const footer = [
      <Box key="last" flexGrow={1}>
        <Text dimColor size="caption" wrap="truncate-end">
          {lastParts.length > 0 ? `Last reply  ·  ${lastParts.join('  ·  ')}` : ' '}
        </Text>
      </Box>,
    ]
    if (working) footer.push(toggle('Collapse ▴', false))

    return (
      <Box flexDirection="column" gap="sm" paddingX="md" paddingY="sm">
        <Box flexDirection="row" gap="xl">
          {cells}
        </Box>
        <Box flexDirection="row" alignItems="center" justifyContent="space-between" gap="md">
          {footer}
        </Box>
      </Box>
    )
  })
}
