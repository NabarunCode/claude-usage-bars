// Renders the README screenshots: node shoot.js [out-dir]
const { chromium } = require('playwright')
const path = require('path'), fs = require('fs')
const OUT = process.argv[2] ?? path.join(__dirname, '..', 'images')
const NOW = '2026-12-02T14:08:00Z'
const T = Date.parse(NOW)
const MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR
const t = m => new Date(T + m * MIN).toISOString()
const WEEK_RESET = '2026-12-05T14:00:00Z'

const usage = ({ ctx, five, fiveIn = 130, week, usd, cache, startedMin = 84 }) => ({
  startedAt: T - startedMin * MIN,
  context: { tokens: Math.round(ctx * 2000), window: 200_000, percent: ctx },
  rateLimits: [
    ...(five === undefined ? [] : [{ kind: 'five_hour', percentUsed: five, resetsAt: t(fiveIn) }]),
    ...(week === undefined ? [] : [{ kind: 'seven_day', percentUsed: week, resetsAt: WEEK_RESET }]),
  ],
  cost: usd === undefined ? undefined : { usd },
  promptCache: cache ? { isWarm: true, expiresAt: T + 5000 + cache * 1000, ttl: '5m', recacheTokens: 84_000 } : undefined,
})

// Earlier readings of the account, so forecasts use a recent rate.
const samples = (fiveFrom, fiveTo, weekFrom, weekTo, fiveIn = 130, mins = 40) =>
  Array.from({ length: 9 }, (_, i) => {
    const k = i / 8
    return { t: T - (1 - k) * mins * MIN, f: fiveFrom + (fiveTo - fiveFrom) * k, fr: Date.parse(t(fiveIn)), w: weekFrom + (weekTo - weekFrom) * k, wr: Date.parse(WEEK_RESET) }
  })
const history = [0.12, 0.31, 0.08, 0.44, 0.27, 0.52, 0.19, 0.61, 0.35].map(usd => ({ usd, pts: usd * 6 }))

const weekStore = () => {
  const days = {}, sessions = [], s = []
  const dk = at => { const d = new Date(at); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
  const perDay = [6, 11, 4, 9, 14, 7, 12]
  let w = 0
  for (let i = 6; i >= 0; i--) {
    const at = T - i * DAY
    const hours = Array.from({ length: 24 }, (_, h) => (h >= 9 && h <= 18 ? (Math.sin(h + i) + 1.3) * 0.4 : h > 19 && h < 23 ? 0.2 : 0))
    days[dk(at)] = { usd: hours.reduce((a, b) => a + b, 0), replies: 20 + i * 3, hours }
    s.push({ t: at - 10 * HOUR, w, wr: Date.parse(WEEK_RESET) })
    w += perDay[6 - i]
    s.push({ t: at - HOUR, w, wr: Date.parse(WEEK_RESET) })
  }
  for (const [folder, usd, replies] of [['my-app', 14.2, 96], ['api-gateway', 9.8, 61], ['docs-site', 3.1, 22], ['infra', 2.4, 15], ['scratch', 0.9, 7]])
    sessions.push({ sid: folder, startedAt: T - 2 * DAY, lastAt: T - HOUR, usd, replies, folder })
  return { days, sessions, samples: s }
}

const scenarios = {
  hot: {
    usage: usage({ ctx: 79, five: 81, fiveIn: 150, week: 72, usd: 11.47, cache: 222, startedMin: 158 }),
    store: { samples: samples(62, 80, 70, 71.8, 150) },
    state: { sessionPts: 30 },
    reply: { before: usage({ ctx: 76, five: 77, fiveIn: 150, week: 71.6, usd: 10.53, startedMin: 158 }), ms: 131_000, history },
  },
  normal: {
    usage: usage({ ctx: 42, five: 38, week: 31, usd: 4.12, cache: 251 }),
    store: { samples: samples(33, 38, 30.5, 31) },
    reply: { before: usage({ ctx: 40, five: 36, week: 30.8, usd: 3.81 }), ms: 48_000, history },
    state: { sessionPts: 7 },
  },
  week: { usage: usage({ ctx: 42, five: 38, week: 63, usd: 4.12 }), store: weekStore(), pane: true, columns: 72 },
}
const scenes = [
  { file: 'card-ahead-of-pace.png', theme: 'light', sc: 'hot', kind: 'card' },
  { file: 'card-dark.png', theme: '', sc: 'hot', kind: 'card' },
  { file: 'card-working.png', theme: 'light', sc: 'normal', kind: 'card', working: true },
  { file: 'card-working-dark.png', theme: '', sc: 'normal', kind: 'card', working: true },
  { file: 'terminal.png', theme: 'dark', sc: 'hot', kind: 'term' },
  // The toast over the folded line, so it doesn't repeat the full card.
  { file: 'toast.png', theme: 'light', sc: 'hot', kind: 'toast', working: true },
  { file: 'toast-dark.png', theme: '', sc: 'hot', kind: 'toast', working: true },
  { file: 'week-pane.png', theme: 'light', sc: 'week', kind: 'pane' },
  { file: 'week-pane-dark.png', theme: '', sc: 'week', kind: 'pane' },
  { file: 'card-narrow.png', theme: 'light', sc: 'normal', kind: 'card', columns: 58, width: 470 },
  { file: 'card-narrow-dark.png', theme: '', sc: 'normal', kind: 'card', columns: 58, width: 470 },
]
;(async () => {
  const CACHE = path.join(__dirname, '.cache')
  fs.mkdirSync(CACHE, { recursive: true })
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {})
  for (const s of scenes) {
    const p = await b.newPage({ deviceScaleFactor: 2, viewport: { width: 1300, height: 900 }, timezoneId: 'America/New_York', colorScheme: s.theme === 'light' ? 'light' : 'dark' })
    p.on('pageerror', e => console.error(s.file, e.message))
    await p.goto('file://' + path.resolve(__dirname, 'page.html'))
    const out = await p.evaluate(async ({ s, sc, NOW }) => {
      const root = document.getElementById('root')
      const card = '<div class="card" id="card"></div>'
      const dock = `<div class="dock shot"${s.width ? ` style="width:${s.width}px"` : ''}>${card}<div class="prompt"><span>Reply to Claude…</span><span class="send"></span></div></div>`
      if (s.kind === 'card') root.innerHTML = `<div class="frame ${s.theme}">${dock}</div>`
      else if (s.kind === 'pane') root.innerHTML = `<div class="frame ${s.theme}"><div class="pane shot"><div class="pane-title">This week</div>${card}</div></div>`
      else if (s.kind === 'toast') root.innerHTML = `<div class="frame ${s.theme}"><div class="toast-demo" id="toast"></div>${dock}</div>`
      else root.innerHTML = `<div class="frame"><div class="term"><div class="bar">Terminal</div>
        <div style="padding:14px 16px 4px;color:#ccc">● Done. Added validateSignup and 9 tests. All 214 tests pass.</div>${card}
        <div class="tp" style="border:1px solid #3a3a3a;border-radius:6px;margin:0 16px 16px;padding:10px 12px"><b>&gt;</b> </div></div></div>`
      const r = await window.renderCard(document.getElementById('card'), { ...sc, now: NOW, working: s.working, terminal: s.kind === 'term', columns: s.columns ?? sc.columns })
      if (s.kind === 'toast') document.getElementById('toast').textContent = '⚠  ' + (r.toasts.find(x => /5-hour/.test(x)) ?? r.toasts[0] ?? '')
      await new Promise(r => setTimeout(r, 900))
      return r
    }, { s, sc: scenarios[s.sc], NOW })
    if (s.file === 'card-ahead-of-pace.png') console.log('toasts:', out.toasts)
    await p.locator('.frame').screenshot({ path: path.join(OUT, s.file), omitBackground: true })
    if (s.file === 'card-ahead-of-pace.png') await p.locator('.dock').screenshot({ path: path.join(CACHE, 'card-bare.png'), omitBackground: true })
    if (s.file === 'card-dark.png') await p.locator('.dock').screenshot({ path: path.join(CACHE, 'card-bare-dark.png'), omitBackground: true })
    await p.close()
  }
  await b.close()
})()
