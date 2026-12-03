// The card and the week pane, drawn through the plugin as a session would,
// with the engine's readings answered here.
import type { On, SessionContextBreakdown } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'

const NOW = Date.UTC(2026, 11, 3, 12)
const HOUR = 3600_000

type Usage = {
  tokens?: number
  five?: number
  fiveResetsIn?: number
  week?: number
  costUsd?: number
  rough?: boolean
  cache?: { isWarm: boolean; expiresIn?: number; recacheTokens?: number }
}

/** Answers the engine calls the plugin makes, as a session on a plan would. */
function engine(on: On, u: Usage, extra: { toasts?: string[]; filled?: string[]; opened?: string[]; lines?: (string | undefined)[] } = {}) {
  const clock = mock.clock(on, { now: NOW })
  mock.store(on, {})
  mock.env(on, { LANG: 'en_US.UTF-8' })
  on('session.usage', () => ({
    value: {
      startedAt: NOW - 42 * 60_000,
      context: {
        tokens: u.tokens ?? 60_000,
        window: 200_000,
        percent: ((u.tokens ?? 60_000) / 200_000) * 100,
        // Only the fields the plugin reads.
        breakdown: { autoCompactThreshold: 160_000, isAutoCompactEnabled: true } as unknown as SessionContextBreakdown,
      },
      rateLimits: [
        ...(u.five === undefined ? [] : [{ kind: 'five_hour', percentUsed: u.five, resetsAt: new Date(NOW + (u.fiveResetsIn ?? 2.5 * HOUR)).toISOString() }]),
        ...(u.week === undefined ? [] : [{ kind: 'seven_day', percentUsed: u.week, resetsAt: new Date(NOW + 3.5 * 24 * HOUR).toISOString() }]),
      ],
      cost: u.costUsd === undefined ? undefined : { usd: u.costUsd, ...(u.rough ? { hasUnknownPrice: true } : {}) },
      promptCache: u.cache
        ? { isWarm: u.cache.isWarm, expiresAt: u.cache.expiresIn === undefined ? undefined : NOW + u.cache.expiresIn, ttl: '5m', recacheTokens: u.cache.recacheTokens }
        : undefined,
    },
  }))
  on('session.model', () => ({ value: 'claude-opus-5-5' }))
  on('session.id', () => ({ value: 'test-session' }))
  on('session.cwd', () => ({ value: '/home/me/app' }))
  on('session.surfaces', () => ({ value: ['terminal'] }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('command.register', () => ({ value: { command: 'usage-bars' } }))
  on('ui.toast', (_, e) => {
    if (!e.isRemoval) extra.toasts?.push(e.text)
    return { value: undefined }
  })
  on('ui.status', (_, e) => {
    extra.lines?.push(e.text)
    return { value: undefined }
  })
  on('ui.notify', () => ({ value: { isSent: true as const, channel: 'terminal_bell' as const } }))
  on('prompt.fill', (_, e) => {
    extra.filled?.push(e.text)
    return { isFilled: true, text: e.text, cursor: e.text.length }
  })
  on('ui.open', (_, e) => {
    extra.opened?.push(e.focus && e.closeOnEscape ? `${e.id} (focus, Esc)` : e.id)
    return { value: { isPlaced: true } }
  })
  return clock
}

const CARD = {
  plugin: 'usage-bars',
  component: 'AbovePrompt',
  props: { hasSurvey: false, isCollapsed: false, isWorking: false, bodyColumns: 110, maxRows: 14, scroll: { offset: 0, bodyRows: 14 }, view: {} },
} as const

const texts = async (ui: { find: (q: { type: 'Text'; text?: RegExp }) => Promise<{ text?: string } | undefined> }, re: RegExp) =>
  (await ui.find({ type: 'Text', text: re }))?.text

for (const surface of ['terminal', 'desktop'] as const) {
  test(`the card shows every bar and its forecast (${surface})`, async ($, on) => {
    engine(on, { tokens: 60_000, five: 30, week: 20, costUsd: 1.25 })
    await $.session.start({ cwd: '/', surface, isInteractive: true })
    const ui = await $.ui.mount({ ...CARD, surface })
    expect(await texts(ui, /^Context$/)).toBe('Context')
    expect(await texts(ui, /5-hour/)).toBeDefined()
    expect(await texts(ui, /Weekly/)).toBeDefined()
    expect(await texts(ui, /until summary/)).toMatch(/100k until summary/)
    expect(await texts(ui, /\$1\.25/)).toBeDefined()
    await ui.unmount()
  })

  test(`a limit running hot gets a headline and a reset alarm (${surface})`, async ($, on) => {
    const toasts: string[] = []
    engine(on, { five: 92, fiveResetsIn: 2.5 * HOUR, week: 20 }, { toasts })
    await $.session.start({ cwd: '/', surface, isInteractive: true })
    const ui = await $.ui.mount({ ...CARD, surface })
    expect(await texts(ui, /runs out|Full in|full in/i)).toBeDefined()
    // The toast at the alert level said so once.
    expect(toasts.some(t => /92%/.test(t))).toBe(true)
    await ui.press({ key: 'notify' })
    expect(await ui.find({ type: 'Button', key: 'alarm' })).toBeDefined()
    await ui.press({ key: 'alarm' })
    expect(await ui.find({ type: 'Button', key: 'alarm' })).toBeUndefined()
    await ui.unmount()
  })

  test(`Compact now compacts at once (${surface})`, async ($, on) => {
    const filled: string[] = []
    const toasts: string[] = []
    engine(on, { tokens: 140_000, five: 10, week: 10 }, { filled, toasts })
    let compacted = 0
    on('session.compact', () => {
      compacted++
      return { messages: [{ role: 'user' as const, text: 'Summary of the conversation so far.', toolUses: [] }], tokensBefore: 140_000, tokensAfter: 21_000 }
    })
    await $.session.start({ cwd: '/', surface, isInteractive: true })
    const ui = await $.ui.mount({ ...CARD, surface })
    await ui.press({ key: 'compact' })
    expect(compacted).toBe(1)
    expect(filled).toEqual([])
    expect(toasts.at(-1)).toBe('Compacted: 140k → 21k tokens.')
    await ui.unmount()
  })

  test(`Compact now falls back to the prompt box when compacting is refused (${surface})`, async ($, on) => {
    const filled: string[] = []
    engine(on, { tokens: 140_000, five: 10, week: 10 }, { filled })
    on('session.compact', () => {
      throw new Error('refused')
    })
    await $.session.start({ cwd: '/', surface, isInteractive: true })
    const ui = await $.ui.mount({ ...CARD, surface })
    await ui.press({ key: 'compact' })
    expect(filled).toEqual(['/compact'])
    await ui.unmount()
  })

}

test('while Claude replies, the card folds to one line and can open again', async ($, on) => {
  engine(on, { tokens: 60_000, five: 30, week: 20 })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const ui = await $.ui.mount({ ...CARD, surface: 'terminal', props: { ...CARD.props, isWorking: true } })
  expect(await texts(ui, /until summary/)).toBeUndefined()
  await ui.press({ key: 'toggle' })
  expect(await texts(ui, /until summary/)).toBeDefined()
  await ui.unmount()
})

test('a cost with an unpriced model is marked as rough', async ($, on) => {
  engine(on, { five: 10, week: 10, costUsd: 2, rough: true })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const ui = await $.ui.mount({ ...CARD, surface: 'desktop' })
  expect(await texts(ui, /\$2\.00\?/)).toBeDefined()
  await ui.unmount()
})

test('an API-key session with no plan limits still shows context and cost', async ($, on) => {
  engine(on, { tokens: 30_000, costUsd: 0.4 })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const ui = await $.ui.mount({ ...CARD, surface: 'terminal' })
  expect(await texts(ui, /5-hour/)).toBeUndefined()
  expect(await texts(ui, /\$0\.40/)).toBeDefined()
  await ui.unmount()
})

test('the week button opens the pane, which draws on both surfaces', async ($, on) => {
  const opened: string[] = []
  engine(on, { five: 30, week: 20, costUsd: 1 }, { opened })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const card = await $.ui.mount({ ...CARD, surface: 'desktop' })
  await card.press({ key: 'week' })
  expect(opened).toEqual(['usage-week (focus, Esc)'])
  expect(await card.find({ type: 'Button', key: 'week' })).toMatchObject({ props: { hotkey: 'w' } })
  await card.unmount()
  for (const surface of ['terminal', 'desktop'] as const) {
    const pane = await $.ui.mount({
      plugin: 'usage-bars',
      surface,
      component: 'Pane',
      requestId: 'usage-week',
      props: { title: 'This week', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 30 }, view: {} },
    })
    expect(await texts(pane, /this computer/i)).toBeDefined()
    expect(await texts(pane, /how much of the window has passed/)).toBeDefined()
    await pane.unmount()
  }
})

test('the status density leaves the band to Claude Code and writes the status line', { options: { density: 'status' } }, async ($, on) => {
  const lines: (string | undefined)[] = []
  engine(on, { tokens: 60_000, five: 30, week: 20 }, { lines })
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>engine</Text>
  })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const ui = await $.ui.mount({ ...CARD, surface: 'terminal' })
  expect(await texts(ui, /engine/)).toBe('engine')
  expect(lines.at(-1)).toMatch(/Context 30% · 5h 30% · Weekly 20%/)
  await ui.unmount()
})

test('the card speaks the language chosen in settings', { options: { language: 'de' } }, async ($, on) => {
  engine(on, { tokens: 60_000, five: 30, week: 20 })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const ui = await $.ui.mount({ ...CARD, surface: 'desktop' })
  expect(await texts(ui, /^Kontext$/)).toBe('Kontext')
  await ui.unmount()
})

test("a finished reply counts toward this session's share and the last-reply line", async ($, on) => {
  const u: Usage = { tokens: 60_000, five: 30, week: 20, costUsd: 1 }
  const clock = engine(on, u)
  on('prompt.submit', (_, e) => ({ text: e.text }))
  on('turn.complete', () => ({ text: 'done' }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.prompt.submit({ text: 'hi', wait: true, origin: { kind: 'composer' } })
  await clock.advance(95_000)
  Object.assign(u, { five: 36, costUsd: 1.5, tokens: 68_000 })
  await $.turn.complete({ reason: 'answer', answer: 'done', durationMs: 95_000, isAborted: false, turnId: 't1' })
  const ui = await $.ui.mount({ ...CARD, surface: 'desktop' })
  expect(await texts(ui, /Last reply/)).toMatch(/1m 35s/)
  expect(await texts(ui, /\$0\.50/)).toBeDefined()
  expect(await texts(ui, /^≈6%$/)).toBe('≈6%')
  await ui.unmount()
})

test('the terminal draws its bars as text', async ($, on) => {
  engine(on, { tokens: 60_000, five: 30, week: 20 })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const ui = await $.ui.mount({ ...CARD, surface: 'terminal' })
  expect(JSON.stringify(await ui.drawn())).toContain('━')
  await ui.unmount()
})
