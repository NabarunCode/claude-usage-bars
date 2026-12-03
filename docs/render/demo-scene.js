// The animated README demo. setFrame(t) is called with increasing t (seconds).
const T0 = Date.parse('2026-12-02T14:08:00Z')
const SIM = 90_000 // simulated ms per video second
const WEEK_RESET = '2026-12-05T14:00:00Z'
const FIVE_RESET = new Date(T0 + 3 * 3600_000).toISOString()
const P1 = 'Refactor the auth module and update its tests'
const P2 = 'Now migrate the other 40 endpoints to it'
const END = 16.5

const lerpKeys = (keys, t) => {
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1] = keys[i]
    const [t0, v0] = keys[i - 1]
    if (t <= t1) { const k = Math.max(0, (t - t0) / (t1 - t0)); const e = k * k * (3 - 2 * k); return v0 + (v1 - v0) * e }
  }
  return keys[keys.length - 1][1]
}
const CTX = [[0, 18], [2.6, 18], [5.2, 47], [8.6, 47], [12.3, 80]]
const FIVE = [[0, 22], [2.6, 22], [5.2, 38], [8.6, 38], [12.3, 74]]
const WEEK = [[0, 30], [2.6, 30], [5.2, 31.5], [8.6, 31.5], [12.3, 34]]
const COST = [[0, 0.84], [2.6, 0.84], [5.2, 2.31], [8.6, 2.31], [12.3, 5.4]]

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const tool = (name, arg) => `<div class="tool"><b>●</b> ${name} <span style="opacity:.8">${esc(arg)}</span></div>`
const T1 = [[3.0, tool('Read', 'src/auth/session.ts')], [3.5, tool('Read', 'src/auth/tokens.ts')], [4.1, tool('Edit', 'src/auth/session.ts')], [4.6, tool('Write', 'src/auth/refresh.ts')], [5.2, tool('Bash', 'npm test')]]
const T2 = [[9.0, tool('Edit', 'src/api/users.ts')], [9.5, tool('Edit', 'src/api/orders.ts')], [10.1, tool('Edit', 'src/api/billing.ts')], [10.8, tool('Edit', 'src/api/search.ts')], [11.6, tool('Edit', '… 36 more files')], [12.3, tool('Bash', 'npm test')]]

let s, last = -1, fired = new Set()
const once = (k, t, at, fn) => { if (t >= at && !fired.has(k)) { fired.add(k); return fn() } }

window.setup = async theme => {
  document.getElementById('root').innerHTML = `<div class="stage ${theme}"><div class="win" id="win">
    <div class="bar"><span class="dot"></span><span class="dot"></span><span class="dot"></span><span class="title">Claude Code · my-app</span></div>
    <div class="chat" id="chat"></div>
    <div class="dockwrap"><div id="toast"></div>
    <div class="dock"><div class="card" id="card"></div><div class="prompt"><span id="prompt"></span><span class="send"></span></div></div></div>
    </div></div>`
  s = window.makeSession(document.getElementById('card'))
}

// Claude Code reports usage as each tool call lands, so readings move in steps.
const TICKS = [0, ...T1.map(x => x[0]), ...T2.map(x => x[0])]
const tickOf = t => TICKS.filter(x => x <= t).pop() ?? 0

window.setFrame = async t => {
  const now = T0 + t * SIM
  s.setNow(now)
  const r = tickOf(t)
  s.setUsage({
    startedAt: T0 - 52 * 60_000,
    context: { tokens: Math.round(lerpKeys(CTX, r) * 2000), window: 200_000, percent: lerpKeys(CTX, r) },
    rateLimits: [
      { kind: 'five_hour', percentUsed: lerpKeys(FIVE, r), resetsAt: FIVE_RESET },
      { kind: 'seven_day', percentUsed: lerpKeys(WEEK, r), resetsAt: WEEK_RESET },
    ],
    cost: { usd: lerpKeys(COST, r) },
  })
  await once('start', t, 0, () => s.fire('session.start'))
  await once('p1', t, 2.6, () => s.fire('prompt.submit'))
  await once('c1', t, 6.0, () => s.fire('turn.complete'))
  await once('p2', t, 8.6, () => s.fire('prompt.submit'))
  await once('open', t, 10.0, () => s.expand(true))
  await once('c2', t, 13.0, () => s.fire('turn.complete'))
  await s.fire('session.measure')

  const working = (t >= 2.6 && t < 6) || (t >= 8.6 && t < 13)
  await s.render(working)
  if (t >= 9.6 && t < 10.0) document.querySelector('#card .btn')?.classList.add('press')

  // Transcript
  const h = [`<div class="you">Why do users get logged out after 10 minutes?</div>`,
    tool('Grep', 'SESSION_TTL'), tool('Read', 'src/config/auth.ts'),
    `<div class="reply">The session lifetime is set to 600 seconds in <code>src/config/auth.ts</code>, and nothing refreshes it.</div>`,
    `<div class="you">Find where we check session tokens</div>`,
    `<div class="reply">They're checked in <code>src/auth/session.ts</code>, in <code>verifySession</code>.</div>`]
  if (t >= 2.6) h.push(`<div class="you">${P1}</div>`)
  for (const [at, line] of T1) if (t >= at) h.push(line)
  if (t >= 2.6 && t < 6) h.push(`<div class="spin">✻ Working${'.'.repeat(1 + Math.floor(t * 3) % 3)}</div>`)
  if (t >= 6) h.push(`<div class="reply">Done. Split auth into three modules and updated 23 tests. All tests pass.</div>`)
  if (t >= 8.6) h.push(`<div class="you">${P2}</div>`)
  for (const [at, line] of T2) if (t >= at) h.push(line)
  if (t >= 8.6 && t < 13) h.push(`<div class="spin">✻ Working${'.'.repeat(1 + Math.floor(t * 3) % 3)}</div>`)
  if (t >= 13) h.push(`<div class="reply">Migrated all 40 endpoints. 418 tests pass.</div>`)
  document.getElementById('chat').innerHTML = h.join('')

  // Prompt box: type, then clear on submit
  const typing = (txt, a, b) => txt.slice(0, Math.round(txt.length * Math.min(1, (t - a) / (b - a))))
  let p = ''
  if (t >= 1.0 && t < 2.6) p = typing(P1, 1.0, 2.3)
  else if (t >= 7.2 && t < 8.6) p = typing(P2, 7.2, 8.3)
  const caret = Math.floor(t * 2.5) % 2 === 0 ? '<span class="caret"></span>' : ''
  document.getElementById('prompt').innerHTML = p ? `<span class="typed">${esc(p)}</span>${caret}` : `Reply to Claude…`

  // Toasts the plugin raised, shown for up to 4 video seconds
  // A toast stays until the readings move on, so it never disagrees with the card.
  const since = T0 + (TICKS.includes(r) ? r : 0) * SIM
  const live = s.toasts.filter(x => now - x.at < 4 * SIM && (x.at >= since || r >= TICKS[TICKS.length - 1])).slice(-1)
  document.getElementById('toast').innerHTML = live.map(x => `<div class="toast"><i>⚠</i><span>${esc(x.text)}</span></div>`).join('')
}
window.END = END
