// The drawings graphical surfaces show: bars, the cache ring, the reply
// sparkline and the week chart. An image cannot see the app's theme (only the
// system's, which can differ), so every colour here reads on a light and on a
// dark card alike: mid-tone fills of 3:1 or more against white and near-black,
// and ticks with a dark core and a white halo, one of which always shows.
// They keep still for people who ask for reduced motion.

export type Level = 'ok' | 'warn' | 'bad'

export const levelOf = (p: number): Level => (p >= 90 ? 'bad' : p >= 70 ? 'warn' : 'ok')

const STYLE =
  '<style>' +
  '.trk{fill:#8b8b8b;fill-opacity:.24}.ok{fill:#2da44e}.warn{fill:#bf8700}.bad{fill:#e5534b}' +
  '.tick{fill:#1f2328}.cmp{fill:#e5534b}.dim{fill:#8b8b8b;fill-opacity:.5}.now{fill:#8b8b8b}.past{fill-opacity:.55}.txt{fill:#8b8b8b;font:10px system-ui,sans-serif}' +
  // The halo keeps a tick visible on any fill and on either theme.
  '.tick,.cmp{stroke:#fff;stroke-width:1.5;paint-order:stroke}' +
  '.grow{transform-box:fill-box;transform-origin:left;animation:g .6s cubic-bezier(.2,.8,.2,1) both}' +
  '@keyframes g{from{transform:scaleX(var(--from,1))}to{transform:scaleX(1)}}' +
  '@media (prefers-reduced-motion:reduce){.grow{animation:none}}' +
  '</style>'

export const BAR_W = 160
export const BAR_H = 6
// The image is taller than the bar so a tick can stand above and below it.
export const SVG_H = 12
const BAR_Y = (SVG_H - BAR_H) / 2

const open = (w: number, h: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${STYLE}`

export const BLANK_SVG = `${open(BAR_W, SVG_H)}</svg>`

/**
 * One bar. `pace` draws the clock's tick; `compact` a red tick where the
 * context gets summarized; `from` the value it eases up from after a change.
 */
export const barSvg = (p: number, opts: { pace?: number; compact?: number; from?: number; level?: Level } = {}) => {
  const w = p <= 0 ? 0 : Math.max(BAR_H, (BAR_W * Math.min(100, p)) / 100)
  const r = BAR_H / 2
  const x = (v: number) => Math.max(1, Math.min(BAR_W - 1, (BAR_W * v) / 100))
  // Under 3% a tick would sit on the fill's rounded end and look like a smudge.
  const tick = opts.pace === undefined || opts.pace < 3 ? '' : `<rect class="tick" x="${(x(opts.pace) - 1).toFixed(1)}" width="2" height="${SVG_H}" rx="1"/>`
  const cmp =
    opts.compact === undefined || opts.compact >= 99.5
      ? ''
      : `<rect class="cmp" x="${(x(opts.compact) - 1).toFixed(1)}" y="1" width="2" height="${SVG_H - 2}" rx="1"/>`
  const from = opts.from !== undefined && opts.from < p && p > 0 ? Math.max(0, Math.min(1, opts.from / p)) : undefined
  const grow = from === undefined ? '' : ` grow" style="--from:${from.toFixed(3)}`
  const fill = w > 0 ? `<rect class="${opts.level ?? levelOf(p)}${grow}" y="${BAR_Y}" width="${w.toFixed(1)}" height="${BAR_H}" rx="${r}"/>` : ''
  return `${open(BAR_W, SVG_H)}<rect class="trk" y="${BAR_Y}" width="${BAR_W}" height="${BAR_H}" rx="${r}"/>${fill}${cmp}${tick}</svg>`
}

/** A ring that empties as the prompt cache cools: `left` from 0 to 1. */
export const ringSvg = (left: number) => {
  const s = 12
  const c = s / 2
  const rad = 4.5
  const frac = Math.max(0, Math.min(1, left))
  const cls = frac > 0.2 ? 'ok' : 'warn'
  if (frac >= 0.999) return `${open(s, s)}<circle class="${cls}" cx="${c}" cy="${c}" r="${rad}"/></svg>`
  const a = 2 * Math.PI * frac
  const ex = c + rad * Math.sin(a)
  const ey = c - rad * Math.cos(a)
  const large = frac > 0.5 ? 1 : 0
  const wedge = frac <= 0 ? '' : `<path class="${cls}" d="M${c},${c} L${c},${c - rad} A${rad},${rad} 0 ${large} 1 ${ex.toFixed(2)},${ey.toFixed(2)} Z"/>`
  return `${open(s, s)}<circle class="trk" cx="${c}" cy="${c}" r="${rad}"/>${wedge}</svg>`
}

/** The last replies as tiny bars, the newest highlighted. */
export const sparkSvg = (values: readonly number[]) => {
  const n = Math.max(1, values.length)
  const bw = 4
  const gap = 2
  const h = 12
  const w = n * (bw + gap) - gap
  const max = Math.max(...values, 1e-9)
  const bars = values
    .map((v, i) => {
      const bh = Math.max(1.5, (h * v) / max)
      return `<rect class="${i === values.length - 1 ? 'now' : 'dim'}" x="${i * (bw + gap)}" y="${(h - bh).toFixed(1)}" width="${bw}" height="${bh.toFixed(1)}" rx="1"/>`
    })
    .join('')
  return { source: `${open(w, h)}${bars}</svg>`, width: w, height: h }
}

/** Seven columns of weekly-limit points by day, labelled underneath. */
export const weekSvg = (days: readonly { label: string; value: number; isToday: boolean }[], width = 320) => {
  const h = 96
  const top = 14
  const base = h - 16
  const n = Math.max(1, days.length)
  const slot = width / n
  const bw = Math.min(28, slot * 0.6)
  const max = Math.max(...days.map(d => d.value), 1)
  const esc = (t: string) => t.replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]!)
  const cols = days
    .map((d, i) => {
      const x = i * slot + (slot - bw) / 2
      const bh = d.value <= 0 ? 0 : Math.max(2, ((base - top) * d.value) / max)
      const v = d.value > 0 ? `<text class="txt" x="${(x + bw / 2).toFixed(1)}" y="${(base - bh - 3).toFixed(1)}" text-anchor="middle">${Math.round(d.value)}%</text>` : ''
      return (
        `<rect class="trk" x="${x.toFixed(1)}" y="${top}" width="${bw.toFixed(1)}" height="${base - top}" rx="3"/>` +
        (bh > 0 ? `<rect class="${d.isToday ? 'ok' : 'ok past'}" x="${x.toFixed(1)}" y="${(base - bh).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="3"/>` : '') +
        v +
        `<text class="txt" x="${(x + bw / 2).toFixed(1)}" y="${h - 3}" text-anchor="middle"${d.isToday ? ' font-weight="700"' : ''}>${esc(d.label)}</text>`
      )
    })
    .join('')
  return { source: `${open(width, h)}${cols}</svg>`, width, height: h }
}

/** 24 cells, one per hour of the day, shaded by how much was used then. */
export const hoursSvg = (hours: readonly number[], width = 320) => {
  const h = 30
  const cw = width / 24
  const max = Math.max(...hours, 1e-9)
  const cells = hours
    .map((v, i) => {
      const o = v <= 0 ? 0.08 : 0.2 + (0.8 * v) / max
      return `<rect class="ok" fill-opacity="${o.toFixed(2)}" x="${(i * cw + 1).toFixed(1)}" y="0" width="${(cw - 2).toFixed(1)}" height="16" rx="2"/>`
    })
    .join('')
  const labels = [0, 6, 12, 18].map(i => `<text class="txt" x="${(i * cw + 1).toFixed(1)}" y="${h - 2}">${i}</text>`).join('')
  return { source: `${open(width, h)}${cells}${labels}</svg>`, width, height: h }
}
