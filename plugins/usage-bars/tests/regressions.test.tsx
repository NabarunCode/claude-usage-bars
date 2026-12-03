// Cases from the pre-release review where the card once told the user
// something false. Each stays fixed.
import type { On, SessionContextBreakdown } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'

import { addSample, contextInfo, forecastWith, replyShare, runwayOf, weeklyByDay } from '../hooks/lib/pace'

const NOW = Date.UTC(2026, 11, 3, 12)
const HOUR = 3600_000
type RL = { kind: string; percentUsed: number; resetsAt?: string }
type U = { tokens: number; rl: RL[]; costUsd?: number }

function engine(on: On, u: U, toasts: string[] = []) {
  const clock = mock.clock(on, { now: NOW })
  mock.store(on, {})
  mock.env(on, { LANG: 'en_US.UTF-8' })
  on('session.usage', () => ({
    value: {
      startedAt: NOW - 60_000,
      context: {
        tokens: u.tokens,
        window: 200_000,
        percent: u.tokens / 2000,
        breakdown: { autoCompactThreshold: 160_000, isAutoCompactEnabled: true } as unknown as SessionContextBreakdown,
      },
      rateLimits: u.rl,
      cost: u.costUsd === undefined ? undefined : { usd: u.costUsd },
    },
  }))
  on('session.model', () => ({ value: 'claude-opus-5-5' }))
  on('session.id', () => ({ value: 's1' }))
  on('session.cwd', () => ({ value: '/x/app' }))
  on('session.surfaces', () => ({ value: ['terminal'] }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('command.register', () => ({ value: { command: 'usage-bars' } }))
  on('ui.toast', (_, e) => {
    if (!e.isRemoval) toasts.push(e.text)
    return { value: undefined }
  })
  on('ui.status', () => ({ value: undefined }))
  on('ui.notify', () => ({ value: { isSent: true as const, channel: 'terminal_bell' as const } }))
  on('prompt.submit', (_, e) => ({ text: e.text }))
  on('turn.complete', () => ({ text: 'done' }))
  return clock
}

const CARD = {
  plugin: 'usage-bars',
  component: 'AbovePrompt',
  surface: 'terminal',
  props: { hasSurvey: false, isCollapsed: false, isWorking: false, bodyColumns: 110, maxRows: 14, scroll: { offset: 0, bodyRows: 14 }, view: {} },
} as const
const drawn = async (ui: { drawn: () => Promise<unknown> }) => JSON.stringify(await ui.drawn())
const done = (turnId: string, agentId?: string) => ({ reason: 'answer' as const, answer: 'done', durationMs: 1, isAborted: false, turnId, ...(agentId ? { agentId } : {}) })
const submit = { text: 'hi', wait: true, origin: { kind: 'composer' as const } }

test("a new session's first reply does not claim the account's whole 5-hour figure", async ($, on) => {
  const u: U = { tokens: 20_000, rl: [], costUsd: 0 }
  const clock = engine(on, u)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.prompt.submit(submit)
  await clock.advance(20_000)
  Object.assign(u, { costUsd: 0.1, rl: [{ kind: 'five_hour', percentUsed: 62, resetsAt: new Date(NOW + 2 * HOUR).toISOString() }] })
  await $.turn.complete(done('t1'))
  const ui = await $.ui.mount(CARD)
  const d = await drawn(ui)
  expect(d).not.toContain('62% of 5h')
  expect(d).toContain('"0%"')
  await ui.unmount()
})

test('a helper agent finishing mid-reply does not end the measured reply', async ($, on) => {
  const r = new Date(NOW + 2 * HOUR).toISOString()
  const u: U = { tokens: 20_000, rl: [{ kind: 'five_hour', percentUsed: 30, resetsAt: r }], costUsd: 1 }
  const clock = engine(on, u)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.prompt.submit(submit)
  await clock.advance(10_000)
  Object.assign(u, { costUsd: 1.1, rl: [{ kind: 'five_hour', percentUsed: 31, resetsAt: r }] })
  await $.turn.complete(done('sub1', 'agent-1'))
  await clock.advance(90_000)
  Object.assign(u, { costUsd: 2, rl: [{ kind: 'five_hour', percentUsed: 38, resetsAt: r }] })
  await $.turn.complete(done('t1'))
  const ui = await $.ui.mount(CARD)
  const d = await drawn(ui)
  expect(d).toContain('8% of 5h')
  expect(d).toContain('took 1m 40s')
  await ui.unmount()
})

test('after a reset the card stops saying the limit is reached', async ($, on) => {
  const clock = engine(on, { tokens: 20_000, rl: [{ kind: 'five_hour', percentUsed: 100, resetsAt: new Date(NOW + 10 * 60_000).toISOString() }] })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await clock.advance(40 * 60_000)
  const ui = await $.ui.mount(CARD)
  const d = await drawn(ui)
  expect(d).not.toContain('reached')
  expect(d).toContain('updates after your next message')
  await ui.unmount()
})

test('a nearly used-up spend limit is never "plenty of room"', async ($, on) => {
  engine(on, { tokens: 20_000, rl: [{ kind: 'spend_limit', percentUsed: 97 }] })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const ui = await $.ui.mount(CARD)
  const d = await drawn(ui)
  expect(d).not.toContain('Plenty')
  expect(d).toContain('Spend limit is 97% used')
  await ui.unmount()
})

test('a spend limit with no reset time toasts once, not on every reading', async ($, on) => {
  const toasts: string[] = []
  engine(on, { tokens: 20_000, rl: [{ kind: 'spend_limit', percentUsed: 85 }] }, toasts)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  for (let i = 0; i < 3; i++) await $.turn.complete(done(`t${i}`))
  expect(toasts.filter(t => /spend limit/i.test(t))).toEqual(['The spend limit is 85% used.'])
})

test('limit alerts already shown are not repeated by the next session', async ($, on) => {
  const toasts: string[] = []
  engine(on, { tokens: 20_000, rl: [{ kind: 'five_hour', percentUsed: 85, resetsAt: new Date(NOW + 2 * HOUR).toISOString() }] }, toasts)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  expect(toasts.filter(t => /85% used/.test(t)).length).toBe(1)
})

test('limit alerts switched off show no toasts, and the card still warns', { options: { limitAlerts: false } }, async ($, on) => {
  const toasts: string[] = []
  engine(on, { tokens: 20_000, rl: [{ kind: 'five_hour', percentUsed: 96, resetsAt: new Date(NOW + 2 * HOUR).toISOString() }] }, toasts)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.turn.complete(done('t1'))
  expect(toasts.filter(t => /5-hour/i.test(t))).toEqual([])
  const ui = await $.ui.mount(CARD)
  expect(await drawn(ui)).toContain('96%')
  await ui.unmount()
})

test('a narrow column keeps the reset time in its short form instead of cutting it', async ($, on) => {
  engine(on, { tokens: 20_000, rl: [{ kind: 'five_hour', percentUsed: 60, resetsAt: new Date(NOW + 2 * HOUR + 27 * 60_000).toISOString() }, { kind: 'seven_day', percentUsed: 30, resetsAt: new Date(NOW + 3 * 24 * HOUR).toISOString() }] })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const wide = await $.ui.mount({ ...CARD, props: { ...CARD.props, bodyColumns: 200 } })
  expect(await drawn(wide)).toContain('2h 27m to reset')
  await wide.unmount()
  const narrow = await $.ui.mount({ ...CARD, props: { ...CARD.props, bodyColumns: 100 } })
  const d = await drawn(narrow)
  expect(d).toContain('↻ 2h 27m')
  expect(d).not.toContain('to reset')
  await narrow.unmount()
})

test('"Show details" folds back once the reply ends', async ($, on) => {
  engine(on, { tokens: 20_000, rl: [{ kind: 'five_hour', percentUsed: 30, resetsAt: new Date(NOW + 2 * HOUR).toISOString() }] })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const working = { ...CARD, props: { ...CARD.props, isWorking: true } }
  let ui = await $.ui.mount(working)
  await ui.press({ key: 'toggle' })
  expect(await drawn(ui)).toContain('until summary')
  await ui.unmount()
  await $.prompt.submit(submit)
  await $.turn.complete(done('t1'))
  ui = await $.ui.mount(working)
  expect(await drawn(ui)).not.toContain('until summary')
  await ui.unmount()
})

test('the arithmetic behind those cases', async () => {
  // No reading at the start: no share.
  expect(replyShare({ start: undefined, end: 62, startReset: undefined, endReset: NOW, ownUsd: 0.1, othersUsd: 0 })).toBeUndefined()
  // Two used-up limits: work resumes with the one whose reset is unknown, so it is named.
  const ctx = contextInfo(1000, 200_000, 0.5, 160_000)
  const sp = { kind: 'spend_limit', percentUsed: 104, forecast: forecastWith('spend_limit', 104, undefined, NOW, undefined) }
  const fv = { kind: 'five_hour', percentUsed: 100, resetsAt: NOW + HOUR, forecast: forecastWith('five_hour', 100, NOW + HOUR, NOW, undefined) }
  expect(runwayOf([sp, fv], ctx, undefined)).toEqual({ type: 'reached', kind: 'spend_limit', resetsAt: undefined })
  // 88% after an idle spell: no forecast, but not "plenty" either.
  const f = forecastWith('five_hour', 88, NOW + 2 * HOUR, NOW, 0)
  expect(runwayOf([{ kind: 'five_hour', percentUsed: 88, resetsAt: NOW + 2 * HOUR, forecast: f }], ctx, undefined).type).toBe('high')
  // A forecast past its reset says nothing.
  expect(forecastWith('five_hour', 100, NOW - 60_000, NOW, undefined).verdict).toBeUndefined()
  // Idle sessions repeating old, lower readings do not inflate the week.
  const wr = NOW + 3 * 24 * HOUR
  let s: ReturnType<typeof addSample> = []
  for (const [i, w] of [20, 25, 20, 26, 20, 27].entries()) s = addSample(s, { t: NOW + i * 5 * 60_000, w, wr })
  expect(weeklyByDay(s, () => 'today')).toEqual({ today: 7 })
})
