import { atom, read } from 'claude-code'
import type { EngineInterface, RenderChildren, RenderInput } from 'claude-code'

import type { LimitReading, Snapshot } from '../types'
import { dayKey, fmtCountdown, fmtDuration, fmtSeconds, fmtSpan, fmtTokens, fmtUsd, fmtWeekday, pct, pctSmall } from './lib/format'
import { contextInfo, forecastWith, runwayOf, weeklyByDay } from './lib/pace'
import type { Forecast, LimitView, Runway } from './lib/pace'
import { read as readStore } from './lib/store'
import { BAR_W, BLANK_SVG, SVG_H, barSvg, hoursSvg, levelOf, ringSvg, sparkSvg, weekSvg } from './lib/svg'
import type { Level } from './lib/svg'
import { PANE_ID, armAlarm, cancelAlarm, compactNow, fillPrompt, openPane, toggleExpanded } from './runtime'
import type { Ctx } from './runtime'

export { PANE_ID }

// Declared here too, so the scan can see what each read reads.
const SHAPE = 'v2'
const snap = atom({ plugin: 'usage-bars', key: 'snap' } as const, null, { shape: SHAPE })
const sessionPts = atom({ plugin: 'usage-bars', key: 'sessionPts' } as const, null, { shape: SHAPE })
const lastReply = atom({ plugin: 'usage-bars', key: 'lastReply' } as const, null, { shape: SHAPE })
const replies = atom({ plugin: 'usage-bars', key: 'replies' } as const, [], { shape: SHAPE })
const growth = atom({ plugin: 'usage-bars', key: 'growth' } as const, [], { shape: SHAPE })
const alarm = atom({ plugin: 'usage-bars', key: 'alarm' } as const, null, { shape: SHAPE })
const tick = atom({ plugin: 'usage-bars', key: 'tick' } as const, 0)
const expandWhileWorking = atom({ plugin: 'usage-bars', key: 'expandWhileWorking' } as const, false)
const sharePartial = atom({ plugin: 'usage-bars', key: 'sharePartial' } as const, false)

type Tone = 'warning' | 'error' | undefined
const toneOf = (l: Level): Tone => (l === 'bad' ? 'error' : l === 'warn' ? 'warning' : undefined)
const colorOf = (l: Level) => (l === 'bad' ? 'error' : l === 'warn' ? 'warning' : 'success')
/** A shape beside the colour, so the state reads without telling red from green. */
const glyphOf = (tone: Tone) => (tone === 'error' ? '■ ' : tone === 'warning' ? '▲ ' : '')

const verdictText = (c: Ctx, f: Forecast) => {
  const v = f.verdict
  if (!v) return undefined
  const { t } = c
  const text =
    v.key === 'reached'
      ? t.limitReached
      : v.key === 'full'
        ? t.fullIn(fmtSpan(f.msToFull ?? 0))
        : v.key === 'ahead'
          ? t.aheadPace
          : v.key === 'on'
            ? t.onPace
            : t.underPace
  return { text, tone: v.tone as Tone }
}

const SPARK = '▁▂▃▄▅▆▇█'
const sparkText = (values: readonly number[]) => {
  const max = Math.max(...values, 1e-9)
  return values.map(v => SPARK[Math.min(7, Math.max(0, Math.round((7 * v) / max)))]).join('')
}
const ringText = (frac: number) => (frac > 0.8 ? '●' : frac > 0.55 ? '◕' : frac > 0.3 ? '◑' : frac > 0.05 ? '◔' : '○')

export async function drawCard($: EngineInterface, e: RenderInput<'AbovePrompt'>, s: Snapshot, c: Ctx) {
  const els = $.ui.resolve(e)
  const { Box, Text, Button } = els
  // The terminal draws no vector art (its resolve may still hand back an Svg that draws nothing).
  const Svg = e.surface !== 'terminal' && 'Svg' in els ? els.Svg : undefined
  await read($, tick) // countdowns redraw as it moves
  const now = await $.clock.now()
  const { t, settings } = c
  const columns = e.props.bodyColumns ?? 120

  const info = contextInfo(s.contextTokens, s.contextWindow, s.contextPercent, s.compactAt)
  const views: LimitView[] = s.limits.map(l => ({ ...l, forecast: forecastWith(l.kind, l.percentUsed, l.resetsAt, now, s.rates[l.kind]) }))
  // A limit past its reset: the figure is old until the next response brings a new one.
  const isStale = (l: LimitView) => l.resetsAt !== undefined && l.resetsAt <= now
  const five = views.find(l => l.kind === 'five_hour')
  const week = views.find(l => l.kind === 'seven_day')
  const spend = views.find(l => l.kind === 'spend_limit')
  const sharePts = await read($, sessionPts)
  const used = five ? (sharePts ?? 0) : undefined
  const partial = await read($, sharePartial)
  const g = await read($, growth)
  const avgGrowth = g.length >= 2 ? g.reduce((a, b) => a + b, 0) / g.length : undefined
  const runway = runwayOf(views.filter(l => !isStale(l)), info, avgGrowth, settings.alertAt)
  const animate = now - s.takenAt < 1500
  const ctxLevel = levelOf(info.fill)

  const working = e.props.isWorking
  const expanded = await read($, expandWhileWorking)
  const toggle = (label: string, to: boolean) => (
    <Button key="toggle" plain dimColor hotkey="d" label={label} onPress={() => toggleExpanded($, to)} />
  )

  // One line: while Claude is replying, or for people who chose it.
  if ((working && !expanded) || settings.density === 'line') {
    const seg = (key: string, label: string, percent: number, tone: Tone, approx = false) => (
      <Text key={key} size="caption">
        <Text dimColor>{`${label} `}</Text>
        <Text weight="semibold" tabular color={tone}>
          {`${glyphOf(tone)}${approx ? '≈' : ''}${approx ? pctSmall(percent) : pct(percent)}`}
        </Text>
      </Text>
    )
    const limTone = (l: LimitView) => (l.percentUsed >= 90 ? 'error' : (l.forecast.verdict?.tone ?? toneOf(levelOf(l.percentUsed))))
    const segs = [seg('ctx', t.context, info.percent, toneOf(ctxLevel))]
    for (const [key, label, l] of [['5h', t.short5h, five], ['7d', t.shortWeek, week], ['sp', t.spend, spend]] as const) {
      if (l && !isStale(l)) segs.push(seg(key, label, l.percentUsed, limTone(l)))
    }
    // The forecast matters most while Claude works: keep it on the one line.
    if (runway.type === 'limit' && runway.replies !== undefined) {
      // The summary comes first; the limit follows in the same words as the full card.
      segs.unshift(
        <Text key="runway" size="caption">
          <Text weight="semibold" color="warning">{`▲ ${t.repliesLeft(runway.replies)}`}</Text>
          <Text dimColor>{` · ${t.limitAtPace(c.titleOf(runway.kind), fmtSpan(runway.ms))}`}</Text>
        </Text>,
      )
    } else if (runway.type === 'limit') {
      segs.unshift(
        <Text key="runway" size="caption" weight="semibold" color="warning">
          {`▲ ${t.workLeft(fmtSpan(runway.ms))}`}
        </Text>,
      )
    } else if (runway.type === 'reached') {
      segs.unshift(
        <Text key="runway" size="caption" weight="semibold" color="error">
          {`■ ${c.titleOf(runway.kind)}: ${t.limitReached}`}
        </Text>,
      )
    }
    if (used !== undefined) segs.push(seg('session', t.session, used, undefined, true))
    segs.push(
      <Text key="time" dimColor size="caption" tabular>
        {fmtDuration(now - s.startedAt)}
      </Text>,
    )
    return (
      <Box flexDirection="row" alignItems="center" justifyContent="space-between" gap="md" paddingX="md" paddingY="xs">
        <Box flexDirection="row" alignItems="center" gap="lg" flexWrap="wrap">
          {segs}
        </Box>
        {working && settings.density !== 'line' ? toggle(t.showDetails, true) : null}
      </Box>
    )
  }

  // The bar sits on a row of its own, so nothing can crowd it. `null` draws an
  // empty spacer the same height, so every column lines up.
  const nCols = 2 + (five ? 1 : 0) + (week ? 1 : 0) + (spend ? 1 : 0)
  // Side by side only when each column gets room for its title and figure;
  // a narrow band (a pane open beside it, a small window) takes two a row.
  const perRow = columns >= nCols * 24 ? nCols : 2
  const colWidth = Math.floor((columns - 4 - (perRow - 1) * 3) / perRow) - 1
  const bar = (
    key: string,
    percent: number | null,
    label: string,
    opts: { pace?: number; compact?: number; level?: Level; alt?: string } = {},
  ) => {
    const p = percent === null ? null : Math.max(0, percent)
    if (Svg) {
      const paceAlt = opts.pace === undefined ? '' : `, ${Math.round(opts.pace)}% of the window has passed`
      const from = animate ? s.prev[key] : undefined
      return (
        <Box width="100%">
          <Svg
            source={p === null ? BLANK_SVG : barSvg(p, { pace: opts.pace, compact: opts.compact, from, level: opts.level })}
            alt={p === null ? label : `${label} ${Math.round(p)}% used${paceAlt}${opts.alt ?? ''}`}
            width={BAR_W}
            height={SVG_H}
          />
        </Box>
      )
    }
    // Terminal: a line of heavy box-drawing characters, the pace mark a ┃,
    // the point auto-summary starts a ┊.
    if (p === null) return <Text> </Text>
    const cells = Math.max(8, Math.min(24, colWidth))
    const filled = p > 0 ? Math.max(1, Math.round((cells * Math.min(100, p)) / 100)) : 0
    const at = (v: number | undefined) => (v === undefined ? -1 : Math.min(cells - 1, Math.floor((cells * v) / 100)))
    const tickAt = opts.pace === undefined || opts.pace < 3 ? -1 : at(opts.pace)
    const cmpAt = opts.compact === undefined || opts.compact >= 99.5 ? -1 : at(opts.compact)
    const level = opts.level ?? levelOf(p)
    return (
      <Text>
        {Array.from({ length: cells }, (_, i) =>
          i === tickAt ? (
            <Text color="text">┃</Text>
          ) : i === cmpAt ? (
            <Text color="error">┊</Text>
          ) : (
            <Text color={i < filled ? colorOf(level) : 'inactive'}>━</Text>
          ),
        )}
      </Text>
    )
  }

  // Title left, figure right, bar under both, detail last.
  const cell = (key: string, title: string, value: string, barNode: RenderChildren, sub: string, note?: { text: string; tone: Tone }) => (
    <Box key={key} flexDirection="column" flexGrow={1} width={0} gap="sm">
      <Box flexDirection="row" justifyContent="space-between" alignItems="flex-end" gap="sm">
        <Text dimColor size="footnote" wrap="truncate-end">
          {title}
        </Text>
        <Text weight="semibold" tabular>
          {value}
        </Text>
      </Box>
      {barNode}
      {note === undefined ? (
        <Text dimColor size="caption" wrap="truncate-end">
          {sub}
        </Text>
      ) : (
        // A warning leads, in its own colour and shape, so a narrow column cuts
        // the reset time rather than it; a plain verdict trails, dim like the rest.
        <Text size="caption" wrap="truncate-end">
          {note.tone ? (
            <Text color={note.tone} weight="medium">
              {`${glyphOf(note.tone)}${note.text}`}
            </Text>
          ) : (
            <Text dimColor>{`${sub} · `}</Text>
          )}
          {note.tone ? sub ? <Text dimColor>{` · ${sub}`}</Text> : null : <Text dimColor>{note.text}</Text>}
        </Text>
      )}
    </Box>
  )

  const ctxSub =
    info.toCompact !== undefined
      ? t.untilSummary(info.toCompact < 1000 ? '<1k' : fmtTokens(info.toCompact))
      : s.compactAt === undefined && s.contextTokens !== undefined && info.percent > 50
        ? t.noAutoCompact
        : t.tokensOf(fmtTokens(info.tokens), fmtTokens(info.window))
  const cellNodes = [
    cell(
      'ctx',
      t.context,
      pct(info.percent),
      bar('ctx', info.percent, t.context, {
        compact: info.compactPercent,
        level: ctxLevel,
        alt: info.compactPercent === undefined ? '' : `, summary starts at ${Math.round(info.compactPercent)}%`,
      }),
      // Near the summary point the caption takes the bar's colour and a shape too.
      ctxLevel === 'ok' ? ctxSub : '',
      ctxLevel === 'ok' ? undefined : { text: ctxSub, tone: toneOf(ctxLevel) },
    ),
  ]
  for (const l of [five, week, spend]) {
    if (!l) continue
    const weekly = l.kind !== 'five_hour'
    if (isStale(l)) {
      cellNodes.push(cell(l.kind, c.titleOf(l.kind), '', bar(l.kind, null, c.titleOf(l.kind)), t.resetDone(c.clockAt(l.resetsAt!))))
      continue
    }
    const pace = l.kind === 'spend_limit' ? undefined : l.forecast.pace
    // A warning and a long reset do not both fit a narrow column: the reset
    // then takes its short form ("↻ 2h 27m") rather than being cut.
    const note = verdictText(c, l.forecast)
    const full = c.resetCaption(l.resetsAt, now, weekly)
    const fits = (note ? note.text.length + 5 : 0) + full.length <= colWidth
    const short = c.resetShort(l.resetsAt, now, weekly)
    // Tighter still, a reset days away keeps just its day ("↻ Sat").
    const room = colWidth - (note ? note.text.length + 5 : 0)
    const resetText =
      fits ? full : short.length <= room || l.resetsAt === undefined || l.resetsAt - now < 24 * 3600_000 ? short : t.resetShort(fmtWeekday(dayKey(l.resetsAt), c.locale))
    // The bar takes the forecast's colour too, so it never looks fine while the text says it runs out.
    const v = l.forecast.verdict
    const level: Level =
      levelOf(l.percentUsed) === 'bad' || v?.tone === 'error' ? 'bad' : levelOf(l.percentUsed) === 'warn' || v?.tone === 'warning' ? 'warn' : 'ok'
    cellNodes.push(
      cell(
        l.kind,
        c.titleOf(l.kind),
        pct(l.percentUsed),
        bar(l.kind, l.percentUsed, c.titleOf(l.kind), { pace, level }),
        resetText,
        note,
      ),
    )
  }
  // Session: its own replies' share of the 5-hour limit, like the other bars.
  const costText =
    settings.showCost && s.costUsd !== undefined ? t.apiCost(`${fmtUsd(s.costUsd)}${s.costIsRough ? '?' : ''}`) : undefined
  cellNodes.push(
    cell(
      'session',
      `${t.session} · ${fmtDuration(now - s.startedAt)}`,
      used === undefined ? '' : `≈${pctSmall(used)}`,
      used === undefined ? bar('session', null, t.session) : bar('session', used, t.session),
      used === undefined ? (costText ?? (settings.showCost ? t.noCost : ' ')) : `${t.of5h}${partial ? ` · ${t.sharePartial}` : ''}${costText ? ` · ${costText}` : ''}`,
    ),
  )
  const rows: RenderChildren[][] = []
  for (let i = 0; i < cellNodes.length; i += perRow) rows.push(cellNodes.slice(i, i + perRow))
  // Keep the last row's columns as wide as the rest.
  const last = rows[rows.length - 1]!
  while (last.length < perRow && rows.length > 1) last.push(<Box key={`pad${last.length}`} flexGrow={1} width={0} />)

  // The one line on top.
  const headline = drawRunway(Text, c, runway, now)

  // Footer: what the last reply used, a sparkline of the recent ones, the cache.
  const lastR = await read($, lastReply)
  const marks = await read($, replies)
  const series = marks.map(m => (m.pts !== undefined ? m.pts : (m.usd ?? 0)))
  const lastParts = lastR
    ? [
        lastR.fivePts !== undefined ? t.ofFiveH(`≈${pctSmall(lastR.fivePts)}`) : undefined,
        settings.showCost && lastR.usd !== undefined ? `≈ ${fmtUsd(lastR.usd)}` : undefined,
        t.took(fmtSeconds(lastR.seconds)),
      ].filter(Boolean)
    : []
  const spark =
    series.length >= 3 ? (
      Svg ? (
        (() => {
          const sp = sparkSvg(series)
          return <Svg key="spark" source={sp.source} alt={`${t.lastReply}: ${series.length}`} width={sp.width} height={sp.height} />
        })()
      ) : (
        <Text key="spark" dimColor size="caption">
          {sparkText(series)}
        </Text>
      )
    ) : null

  let cacheNode: RenderChildren = null
  if (s.cache) {
    const left = s.cache.expiresAt === undefined ? 0 : s.cache.expiresAt - now
    if (s.cache.isWarm && left > 0) {
      const ttl = s.cache.ttlMs ?? 300_000
      const frac = left / ttl
      const label = t.cacheWarm(left < 60_000 ? '<1m' : fmtCountdown(left))
      cacheNode = (
        <Box key="cache" flexDirection="row" alignItems="center" gap="xs">
          {Svg ? <Svg source={ringSvg(frac)} alt={label} width={12} height={12} /> : <Text color={frac > 0.2 ? 'success' : 'warning'}>{ringText(frac)}</Text>}
          <Text dimColor size="caption" tabular>
            {label}
          </Text>
        </Box>
      )
    } else if (s.costUsd !== undefined && s.costUsd > 0) {
      cacheNode = (
        <Text key="cache" dimColor size="caption">
          {`○ ${t.cacheCold}`}
        </Text>
      )
    }
  }

  const footerLeft = (
    <Box key="last" flexDirection="row" alignItems="center" gap="sm" flexGrow={1} width={0}>
      <Text dimColor size="caption" wrap="truncate-end">
        {lastParts.length > 0 ? `${t.lastReply}  ·  ${lastParts.join('  ·  ')}` : ' '}
      </Text>
      {spark}
    </Box>
  )
  const footerRight = [cacheNode, <Button key="week" plain dimColor hotkey="w" label={t.thisWeek} onPress={() => openPane($)} />]
  if (working) footerRight.push(toggle(t.collapse, false))

  // One-click actions, only when they help right now.
  const chips: RenderChildren[] = []
  if (info.compactAt !== undefined && info.fill >= 75 && !working) {
    chips.push(<Button key="compact" variant="primary" hotkey="c" label={t.compactNow} onPress={() => compactNow($)} />)
  }
  const al = await read($, alarm)
  if (al && al.at > now) {
    chips.push(
      <Text key="alarmset" size="caption" color="success">
        {`● ${t.notifySet(c.clockAt(al.at))}`}
      </Text>,
    )
    chips.push(<Button key="alarm" plain dimColor hotkey="x" label={t.cancel} onPress={() => cancelAlarm($)} />)
  } else {
    // A limit used up, about to run out at this pace, or nearly full.
    const target =
      runway.type === 'reached' || (runway.type === 'limit' && runway.ms < 2 * 3600_000)
        ? views.find(v => v.kind === runway.kind)
        : [five, week].filter((l): l is LimitView => !!l && l.percentUsed >= 90).sort((a, b) => b.percentUsed - a.percentUsed)[0]
    if (target?.resetsAt !== undefined && target.resetsAt > now) {
      const at = target.resetsAt
      chips.push(<Button key="notify" hotkey="n" label={t.notifyAtReset} onPress={() => armAlarm($, target.kind, at)} />)
    }
  }
  const weekHot = week && (week.forecast.verdict?.key === 'ahead' || week.forecast.verdict?.key === 'full')
  if (weekHot && s.model && /opus|fable/i.test(s.model)) {
    chips.push(<Button key="model" hotkey="m" label={t.lighterModel} onPress={() => fillPrompt($, '/model sonnet')} />)
  }

  return (
    <Box flexDirection="column" gap="sm" paddingX="md" paddingY="sm">
      {headline}
      {rows.map((r, i) => (
        <Box key={`row${i}`} flexDirection="row" gap="xl">
          {r}
        </Box>
      ))}
      <Box flexDirection="row" alignItems="center" justifyContent="space-between" gap="md">
        {footerLeft}
        <Box flexDirection="row" alignItems="center" gap="md">
          {footerRight}
        </Box>
      </Box>
      {chips.length > 0 ? (
        <Box flexDirection="row" gap="sm" flexWrap="wrap">
          {chips}
        </Box>
      ) : null}
    </Box>
  )
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const drawRunway = (Text: any, c: Ctx, r: Runway, now: number) => {
  const { t } = c
  const when = (at: number | undefined, kind: string) =>
    at === undefined ? t.resetUnknown : kind === 'five_hour' || at - now < 24 * 3600_000 ? c.clockAt(at) : c.dayTimeAt(at)
  if (r.type === 'none') return null
  if (r.type === 'plenty') {
    return (
      <Text key="runway" dimColor size="footnote" wrap="truncate-end">
        {t.plenty}
      </Text>
    )
  }
  if (r.type === 'high') {
    return (
      <Text key="runway" size="footnote" weight="semibold" color={r.percent >= 90 ? 'error' : 'warning'} wrap="truncate-end">
        {`${r.percent >= 90 ? '■' : '▲'} ${t.high(c.titleOf(r.kind), pct(r.percent))}`}
      </Text>
    )
  }
  if (r.type === 'early') {
    return (
      <Text key="runway" dimColor size="footnote" wrap="truncate-end">
        {t.early(c.nameOf(r.kind))}
      </Text>
    )
  }
  if (r.type === 'context') {
    return (
      <Text key="runway" size="footnote" weight="semibold" color="warning" wrap="truncate-end">
        {`▲ ${t.repliesLeft(r.replies)}`}
      </Text>
    )
  }
  if (r.type === 'reached') {
    const left = r.resetsAt === undefined ? 0 : r.resetsAt - now
    return (
      <Text key="runway" size="footnote" weight="semibold" color="error" wrap="truncate-end">
        {`■ ${t.reached(c.titleOf(r.kind), fmtSpan(Math.max(0, left)), when(r.resetsAt, r.kind))}`}
      </Text>
    )
  }
  if (r.replies !== undefined) {
    // The summary is a reply or two away: it leads, and the limit still shows.
    return (
      <Text key="runway" size="footnote" wrap="wrap">
        <Text weight="semibold" color="warning">{`▲ ${t.repliesLeft(r.replies)}`}</Text>
        <Text dimColor>{` · ${t.limitAtPace(c.titleOf(r.kind), fmtSpan(r.ms))}`}</Text>
      </Text>
    )
  }
  return (
    <Text key="runway" size="footnote" wrap="truncate-end">
      <Text weight="semibold">{t.workLeft(fmtSpan(r.ms))}</Text>
      <Text dimColor>{` · ${t.firstOut(c.nameOf(r.kind))} · ${t.resets(when(r.resetsAt, r.kind))}`}</Text>
    </Text>
  )
}

/** The "This week" pane: history kept on this computer by every session. */
export async function drawPane($: EngineInterface, e: RenderInput<'Pane'>, c: Ctx) {
  const els = $.ui.resolve(e)
  const { Box, Text } = els
  // The terminal draws no vector art (its resolve may still hand back an Svg that draws nothing).
  const Svg = e.surface !== 'terminal' && 'Svg' in els ? els.Svg : undefined
  const { t } = c
  const now = await $.clock.now()
  const s = await read($, snap)
  const samples = await readStore($, 'samples', [])
  const days = await readStore($, 'days', {})
  const sessions = await readStore($, 'sessions', [])
  // A column is about 7 px on the desktop; stay a little inside the pane.
  const width = Math.max(200, Math.min(520, (e.props.bodyColumns ?? 60) * 7 - 16))

  const byDay = weeklyByDay(samples, dayKey)
  const keys = Array.from({ length: 7 }, (_, i) => dayKey(now - (6 - i) * 24 * 3600_000))
  const today = dayKey(now)
  const week = s?.limits.find((l: LimitReading) => l.kind === 'seven_day')
  const usd7 = keys.reduce((sum, k) => sum + (days[k]?.usd ?? 0), 0)
  const replies7 = keys.reduce((sum, k) => sum + (days[k]?.replies ?? 0), 0)
  const hours = Array.from({ length: 24 }, (_, h) => keys.reduce((sum, k) => sum + (days[k]?.hours[h] ?? 0), 0))
  const top = sessions
    .filter(x => x.lastAt > now - 7 * 24 * 3600_000)
    .sort((a, b) => b.usd - a.usd)
    .slice(0, 5)
  const hasData = samples.length > 0 || usd7 > 0

  const heading = (key: string, text: string) => (
    <Text key={key} weight="semibold" size="footnote">
      {text}
    </Text>
  )

  const parts: RenderChildren[] = []
  if (week) {
    parts.push(
      <Box key="now" flexDirection="column" gap="xs">
        {heading('nowh', t.paneWeekly)}
        <Text tabular>{t.paneNow(pct(week.percentUsed), c.resetCaption(week.resetsAt, now, true))}</Text>
      </Box>,
    )
  }
  if (!hasData) {
    parts.push(
      <Text key="empty" dimColor>
        {t.paneEmpty}
      </Text>,
    )
  } else {
    if (c.settings.showCost && usd7 > 0) {
      parts.push(
        <Text key="value">
          <Text weight="semibold">{t.paneValue(fmtUsd(usd7))}</Text>
          <Text dimColor>{`  ·  ${t.paneReplies(replies7)}`}</Text>
        </Text>,
      )
    }
    const dayRows = keys.map(k => ({ label: fmtWeekday(k, c.locale), value: byDay[k] ?? 0, isToday: k === today }))
    parts.push(heading('dayh', t.paneByDay))
    if (dayRows.every(d => d.value === 0)) {
      parts.push(
        <Text key="days" dimColor>
          {t.paneByDayEmpty}
        </Text>,
      )
    } else if (Svg) {
      const w = weekSvg(dayRows, width)
      parts.push(<Svg key="days" source={w.source} alt={dayRows.map(d => `${d.label} ${pct(d.value)}`).join(', ')} width={w.width} height={w.height} />)
    } else {
      const max = Math.max(...dayRows.map(d => d.value), 1)
      const room = Math.max(8, Math.min(30, (e.props.bodyColumns ?? 40) - 14))
      parts.push(
        <Box key="days" flexDirection="column">
          {dayRows.map(d => (
            <Text key={d.label} tabular>
              <Text dimColor>{`${d.label.padEnd(4).slice(0, 4)} `}</Text>
              <Text color={d.isToday ? 'warning' : 'success'}>{'█'.repeat(Math.round((room * d.value) / max))}</Text>
              <Text dimColor>{` ${pct(d.value)}`}</Text>
            </Text>
          ))}
        </Box>,
      )
    }
    if (hours.some(h => h > 0)) {
      parts.push(heading('hourh', t.paneHours))
      if (Svg) {
        const hs = hoursSvg(hours, width)
        parts.push(<Svg key="hours" source={hs.source} alt={t.paneHours} width={hs.width} height={hs.height} />)
      } else {
        const max = Math.max(...hours, 1e-9)
        const shade = ' ░▒▓█'
        parts.push(
          <Text key="hours" color="success">
            {hours.map(h => shade[h <= 0 ? 0 : Math.max(1, Math.round((4 * h) / max))]).join('')}
          </Text>,
        )
        parts.push(
          <Text key="hourl" dimColor size="caption">
            {'0     6     12    18'}
          </Text>,
        )
      }
    }
    if (top.length > 0) {
      parts.push(heading('toph', t.paneSessions))
      parts.push(
        <Box key="top" flexDirection="column">
          {top.map(x => (
            <Box key={x.sid} flexDirection="row" justifyContent="space-between" gap="md">
              <Text wrap="truncate-end">{`${x.folder || '~'}  ·  ${fmtWeekday(dayKey(x.lastAt), c.locale)}`}</Text>
              <Text dimColor tabular>
                {`${c.settings.showCost ? `${fmtUsd(x.usd)}  ·  ` : ''}${t.paneReplies(x.replies)}`}
              </Text>
            </Box>
          ))}
        </Box>,
      )
    }
  }
  parts.push(
    <Text key="legend" dimColor size="caption">
      {t.paneLegend}
    </Text>,
  )
  parts.push(
    <Text key="local" dimColor size="caption">
      {t.paneLocal}
    </Text>,
  )
  return (
    <Box flexDirection="column" gap="md" paddingX="sm" paddingY="sm">
      {parts}
    </Box>
  )
}

