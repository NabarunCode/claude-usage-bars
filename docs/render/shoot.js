const { chromium } = require('playwright')
const path = require('path')
const OUT = process.argv[2] ?? path.join(__dirname, '..', 'images')
const NOW = '2026-12-02T14:08:00Z'
const t = m => new Date(Date.parse(NOW) + m * 60000).toISOString()
const scenarios = {
  normal: {
    usage: { startedAt: Date.parse(NOW) - 84 * 60000, context: { tokens: 84300, window: 200000, percent: 42 },
      rateLimits: [{ kind: 'five_hour', percentUsed: 58, resetsAt: t(130) }, { kind: 'seven_day', percentUsed: 31, resetsAt: '2026-12-05T14:00:00Z' }],
      cost: { usd: 4.12 } },
    state: { baseline: { resetsAt: t(130), startPercent: 40, lastPercent: 58, carried: 0 }, lastReply: { seconds: 48, usd: 0.31, fivePts: 2 } },
  },
  hot: {
    usage: { startedAt: Date.parse(NOW) - 158 * 60000, context: { tokens: 171800, window: 200000, percent: 86 },
      rateLimits: [{ kind: 'five_hour', percentUsed: 81, resetsAt: t(165) }, { kind: 'seven_day', percentUsed: 72, resetsAt: '2026-12-04T14:00:00Z' }],
      cost: { usd: 11.47 } },
    state: { baseline: { resetsAt: t(165), startPercent: 22, lastPercent: 81, carried: 0 }, lastReply: { seconds: 131, usd: 0.94, fivePts: 4 } },
  },
}
const scenes = [
  { file: 'hero-dark.png', theme: 'dark', sc: 'normal', kind: 'app' },
  { file: 'hero-light.png', theme: 'light', sc: 'normal', kind: 'app' },
  { file: 'card-ahead-of-pace.png', theme: 'dark', sc: 'hot', kind: 'card' },
  { file: 'card-working.png', theme: 'dark', sc: 'normal', kind: 'card', working: true },
  { file: 'terminal.png', theme: 'dark', sc: 'normal', kind: 'term' },
]
;(async () => {
  const b = await chromium.launch()
  for (const s of scenes) {
    const p = await b.newPage({ deviceScaleFactor: 2, viewport: { width: 1100, height: 900 }, timezoneId: 'America/New_York' })
    await p.goto('file://' + path.resolve(__dirname, 'page.html'))
    await p.evaluate(async ({ s, sc }) => {
      const root = document.getElementById('root')
      const card = '<div class="card" id="card"></div>'
      if (s.kind === 'app') root.innerHTML = `<div class="stage ${s.theme}"><div class="win">
        <div class="bar"><span class="dot"></span><span class="dot"></span><span class="dot"></span><span class="title">Claude Code · my-app</span></div>
        <div class="chat"><div class="you">Add input validation to the signup form and cover it with tests</div>
        <div class="reply">Done. I added a <code>validateSignup</code> helper with checks for email format and password length, wired it into the form's submit handler, and added 9 tests. All 214 tests pass.</div></div>
        <div class="dock">${card}<div class="prompt"><span>Reply to Claude…</span><span class="send"></span></div></div></div></div>`
      else if (s.kind === 'card') root.innerHTML = `<div class="stage ${s.theme}" style="padding:24px"><div class="dock" style="margin:0;width:920px">${card}<div class="prompt"><span>Reply to Claude…</span><span class="send"></span></div></div></div>`
      else root.innerHTML = `<div class="stage" style="background:#1a1a1a"><div class="term"><div class="bar">Terminal</div>
        <div style="padding:14px 16px 4px;color:#ccc">● Done. Added validateSignup and 9 tests. All 214 tests pass.</div>${card}
        <div class="tp" style="border:1px solid #3a3a3a;border-radius:6px;margin:0 16px 16px;padding:10px 12px"><b>&gt;</b> </div></div></div>`
      await window.renderCard(document.getElementById('card'), { ...sc, now: '2026-12-02T14:08:00Z', working: s.working, terminal: s.kind === 'term' })
      await new Promise(r => setTimeout(r, 200))
    }, { s, sc: scenarios[s.sc] })
    await p.locator('.stage').screenshot({ path: path.join(OUT, s.file) })
    await p.close()
  }
  await b.close()
})()
