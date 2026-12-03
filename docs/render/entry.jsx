import React from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { register } from '../../plugins/usage-bars/hooks/register.tsx'

// Browser stand-ins for the elements Claude Code draws. Close enough for README
// screenshots; the real look is checked in Claude Code itself.
const GAP = { xs: 2, sm: 6, md: 12, lg: 16, xl: 28 }
const PAD = { xs: 4, sm: 10, md: 16 }
const g = v => (v === undefined ? undefined : GAP[v] ?? v)
const Box = ({ children, flexDirection = 'row', gap, paddingX, paddingY, flexGrow, flexWrap, width, justifyContent, alignItems }) => (
  <div style={{ display: 'flex', flexDirection, gap: g(gap), padding: `${PAD[paddingY] ?? 0}px ${PAD[paddingX] ?? 0}px`,
    flexGrow, flexWrap, width: width === 0 ? 0 : width, minWidth: 0, justifyContent, alignItems, whiteSpace: 'pre-wrap' }}>{children}</div>
)
const SIZE = { footnote: 13, caption: 12 }
const Text = ({ children, dimColor, size, weight, color, tabular, wrap }) => (
  <span className={color ? 'c-' + color : undefined} style={{
    opacity: dimColor ? 0.62 : undefined, fontSize: SIZE[size], fontWeight: weight === 'semibold' ? 600 : weight === 'medium' ? 500 : undefined,
    fontVariantNumeric: tabular ? 'tabular-nums' : undefined, whiteSpace: wrap === undefined ? undefined : wrap !== 'wrap' ? 'pre' : 'pre-wrap',
    overflow: wrap && wrap !== 'wrap' ? 'hidden' : undefined, textOverflow: wrap && wrap !== 'wrap' ? 'ellipsis' : undefined,
    display: wrap && wrap !== 'wrap' ? 'block' : undefined }}>{children}</span>
)
const Svg = ({ source, alt, width, height }) => <img alt={alt} width={width} height={height} src={'data:image/svg+xml;utf8,' + encodeURIComponent(source)} />
const Button = ({ label, plain, variant, onPress }) => (
  <span className={plain ? 'btn' : variant === 'primary' ? 'chip primary' : 'chip'} onClick={onPress}>{label}</span>
)
// As the terminal draws them: a plain one "w: label" (its hotkey in the accent colour), others "[ label ]".
const TermButton = ({ label, plain, hotkey }) =>
  plain ? (
    <span style={{ opacity: 0.62 }}>
      {hotkey ? <span className="c-accent">{`${hotkey}: `}</span> : null}
      {label}
    </span>
  ) : (
    <b>{`[ ${label} ]`}</b>
  )

/** A fake engine: the plugin's hooks run against figures a scene sets. */
function engine(opts) {
  const handlers = []
  register((ev, a, b) => handlers.push({ ev, match: b ? a : {}, fn: b ?? a }), opts.options ?? {})
  const store = new Map(Object.entries(opts.store ?? {}))
  const versions = new Map()
  const sim = { now: 0, usage: null, toasts: [], statusLine: undefined, opened: [] }
  const $ = {
    state: new Map(Object.entries(opts.state ?? {})),
    clock: { now: async () => sim.now, every: () => ({ cancel() {} }), after: () => ({ cancel() {} }) },
    store: {
      get: async (k, o) => (o?.isVersioned ? { value: store.get(k), version: versions.get(k) ?? 0 } : store.get(k)),
      set: async (k, v) => { store.set(k, v); versions.set(k, (versions.get(k) ?? 0) + 1); return { isSet: true } },
    },
    env: { get: async k => (k === 'LANG' ? opts.lang ?? 'en_US.UTF-8' : undefined) },
    session: {
      usage: async a => {
        const u = sim.usage
        if (a?.breakdown) return { ...u, context: { ...u.context, breakdown: { autoCompactThreshold: opts.compactAt ?? 167_000, isAutoCompactEnabled: opts.compactAt !== 0 } } }
        return u
      },
      id: async () => 'demo', cwd: async () => '/home/me/my-app', model: async () => opts.model ?? 'claude-opus-5-5',
      surfaces: async () => [opts.terminal ? 'terminal' : 'desktop'],
    },
    command: { register: async () => ({}) },
    prompt: { fill: async () => ({}) },
    audio: { play: async () => {} },
    ui: {
      toast: t => sim.toasts.push({ text: t, at: sim.now }), status: t => { sim.statusLine = t },
      notify: async () => ({}), cancelNotify: async () => {}, open: async o => { sim.opened.push(o.id) },
      resolve: () => (opts.terminal ? { Box, Text, Button: TermButton } : { Box, Text, Svg, Button }),
    },
  }
  const find = (ev, e) => handlers.find(h => h.ev === ev && Object.entries(h.match).every(([k, v]) => e[k] === v))
  const pass = async () => null
  return {
    $, sim,
    fire: async (ev, e = {}) => { const h = find(ev, e); return h ? h.fn($, e, pass) : undefined },
    draw: (component, props, requestId) =>
      find('ui.render', { component, requestId })?.fn($, { component, requestId, surface: opts.terminal ? 'terminal' : 'desktop', props }, pass),
  }
}

export async function renderCard(el, sc) {
  const x = engine(sc)
  x.sim.now = Date.parse(sc.now)
  x.sim.usage = sc.usage
  await x.fire('session.start')
  if (sc.reply) {
    // One reply, so the footer has a last-reply line and a sparkline.
    const end = sc.usage
    x.sim.usage = sc.reply.before
    await x.fire('prompt.submit', { text: 'x' })
    x.sim.now += sc.reply.ms
    x.sim.usage = end
    await x.fire('turn.complete', {})
    if (sc.reply.history) x.$.state.set('replies', [...sc.reply.history, ...x.$.state.get('replies').slice(-1)])
  }
  // A moment later, so the bars are drawn settled rather than mid-ease.
  x.sim.now += 5000
  await x.fire('session.measure')
  if (sc.expand) x.$.state.set('expandWhileWorking', true)
  const node = sc.pane
    ? await x.draw('Pane', { bodyColumns: sc.columns ?? 80, title: 'This week' }, 'usage-week')
    : await x.draw('AbovePrompt', { isWorking: !!sc.working, hasSurvey: false, bodyColumns: sc.columns ?? (sc.terminal ? 120 : 110), maxRows: 14 })
  flushSync(() => createRoot(el).render(node))
  return { toasts: x.sim.toasts.map(t => t.text), status: x.sim.statusLine }
}
window.renderCard = renderCard

// A live session for the animated demo: the plugin's own hooks run against
// usage figures and a clock that the demo script moves forward frame by frame.
export function makeSession(el, opts = {}) {
  const x = engine(opts)
  const root = createRoot(el)
  return {
    toasts: x.sim.toasts,
    setUsage: u => { x.sim.usage = u },
    setNow: t => { x.sim.now = t },
    expand: v => x.$.state.set('expandWhileWorking', v),
    seed: (key, value) => x.$.state.set(key, value),
    fire: (ev, e = {}) => x.fire(ev, e),
    render: async working => {
      const node = await x.draw('AbovePrompt', { isWorking: !!working, hasSurvey: false, bodyColumns: 110, maxRows: 14 })
      flushSync(() => root.render(node))
    },
  }
}
window.makeSession = makeSession
