import React from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { register } from '../../plugins/usage-bars/hooks/register.tsx'

const GAP = { xs: 2, sm: 6, md: 12, lg: 16, xl: 28 }
const PAD = { xs: 4, sm: 10, md: 16 }
const g = v => (v === undefined ? undefined : GAP[v] ?? v)
const Box = ({ children, flexDirection = 'row', gap, paddingX, paddingY, flexGrow, width, justifyContent, alignItems }) => (
  <div style={{ display: 'flex', flexDirection, gap: g(gap), padding: `${PAD[paddingY] ?? 0}px ${PAD[paddingX] ?? 0}px`,
    flexGrow, width: width === 0 ? 0 : width, minWidth: 0, justifyContent, alignItems }}>{children}</div>
)
const SIZE = { footnote: 13, caption: 12 }
const Text = ({ children, dimColor, size, weight, color, tabular, wrap }) => (
  <span className={color ? 'c-' + color : undefined} style={{
    opacity: dimColor ? 0.62 : undefined, fontSize: SIZE[size], fontWeight: weight === 'semibold' ? 600 : weight === 'medium' ? 500 : undefined,
    fontVariantNumeric: tabular ? 'tabular-nums' : undefined, whiteSpace: 'nowrap',
    overflow: wrap ? 'hidden' : undefined, textOverflow: wrap ? 'ellipsis' : undefined, display: wrap ? 'block' : undefined }}>{children}</span>
)
const Svg = ({ source, alt, width, height }) => <img alt={alt} width={width} height={height} src={'data:image/svg+xml;utf8,' + encodeURIComponent(source)} />
const Button = ({ label }) => <span className="btn">{label}</span>

export async function renderCard(el, sc) {
  const handlers = {}
  register((ev, a, b) => { handlers[ev] = b ?? a })
  const now = Date.parse(sc.now)
  const $ = {
    state: new Map(Object.entries(sc.state ?? {})),
    clock: { now: async () => now },
    ui: { toast: () => {}, resolve: () => (sc.terminal ? { Box, Text, Button } : { Box, Text, Svg, Button }) },
    session: { usage: async () => sc.usage },
  }
  await handlers['session.start']($, {}, async () => {})
  const node = await handlers['ui.render']($, { props: { isWorking: !!sc.working, hasSurvey: false } }, async () => null)
  createRoot(el).render(node)
}
window.renderCard = renderCard

// A live session for the animated demo: the plugin's own hooks run against
// usage figures and a clock that the demo script moves forward frame by frame.
export function makeSession(el, opts = {}) {
  const handlers = {}
  register((ev, a, b) => { handlers[ev] = b ?? a })
  let usage = null
  let now = 0
  const toasts = []
  const $ = {
    state: new Map(),
    clock: { now: async () => now },
    ui: { toast: t => toasts.push({ text: t, at: now }), resolve: () => (opts.terminal ? { Box, Text, Button } : { Box, Text, Svg, Button }) },
    session: { usage: async () => usage },
  }
  const root = createRoot(el)
  const pass = async () => null
  return {
    toasts,
    setUsage: u => { usage = u },
    setNow: t => { now = t },
    expand: v => $.state.set('expandWhileWorking', v),
    seed: (key, value) => $.state.set(key, value),
    fire: (ev, e = {}) => handlers[ev]($, e, pass),
    render: async working => {
      const node = await handlers['ui.render']($, { props: { isWorking: !!working, hasSurvey: false } }, pass)
      flushSync(() => root.render(node))
    },
  }
}
window.makeSession = makeSession
