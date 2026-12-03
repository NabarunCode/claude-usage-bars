// Renders docs/images/banner.png, banner-dark.png and docs/images/social-preview.png: node banner.js
const { chromium } = require('playwright')
const fs = require('fs'), path = require('path')
// The bare card panel that shoot.js saves (run it first).
const img = f => 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, '.cache', f)).toString('base64')
const icon = 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, '..', '..', 'plugins', 'usage-bars', '.claude-plugin', 'icon.png')).toString('base64')
const css = `
  *{box-sizing:border-box} body{margin:0;font-family:Inter,sans-serif;-webkit-font-smoothing:antialiased}
  .b{position:relative;overflow:hidden;color:#1f2328;background:
     radial-gradient(900px 420px at 88% 120%, rgba(217,119,87,.22), transparent 70%),
     radial-gradient(700px 380px at 0% -20%, rgba(63,185,80,.16), transparent 70%),
     linear-gradient(180deg,#fdfcfa,#f6f3ee)}
  .grid{position:absolute;inset:0;background-image:linear-gradient(rgba(31,35,40,.045) 1px,transparent 1px),linear-gradient(90deg,rgba(31,35,40,.045) 1px,transparent 1px);background-size:32px 32px;mask-image:linear-gradient(180deg,#000,transparent 85%)}
  .dark.b{color:#e6edf3;background:
     radial-gradient(900px 420px at 88% 120%, rgba(217,119,87,.28), transparent 70%),
     radial-gradient(700px 380px at 0% -20%, rgba(63,185,80,.16), transparent 70%),
     linear-gradient(180deg,#161b22,#0d1117)}
  .dark .grid{background-image:linear-gradient(rgba(255,255,255,.04) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.04) 1px,transparent 1px)}
  .dark .tag{color:#9da7b3} .dark .pill{background:#1c2128;border-color:#3d2a22;color:#f0a586}
  .dark .card{box-shadow:0 24px 60px rgba(0,0,0,.5)}
  .dark .icon{box-shadow:0 0 0 1px rgba(255,255,255,.14),0 8px 24px rgba(0,0,0,.4)}
  .row{position:relative;display:flex;align-items:center;gap:22px}
  .icon{width:76px;height:76px;border-radius:18px;box-shadow:0 8px 24px rgba(13,17,23,.18)}
  h1{margin:0;font-size:60px;font-weight:800;letter-spacing:-2px;line-height:1}
  .tag{font-size:22px;white-space:nowrap;color:#57606a;margin-top:10px;font-weight:500}
  .pill{display:inline-flex;align-items:center;gap:8px;margin-top:18px;padding:7px 14px;border-radius:999px;background:#fff;border:1px solid #e6dcd3;font-size:15px;font-weight:600;color:#9a4a2f}
  .pill i{width:8px;height:8px;border-radius:50%;background:#d97757}
  .small h1{font-size:54px} .small .tag{font-size:19px} .small .icon{width:68px;height:68px}
  .fade{position:absolute;left:0;right:0;bottom:0;height:70px;background:linear-gradient(180deg,rgba(255,255,255,0),#fff)}
  .dark .fade{background:linear-gradient(180deg,rgba(13,17,23,0),#0d1117)}
  .card{position:relative;border-radius:16px;box-shadow:0 24px 60px rgba(13,17,23,.16),0 2px 6px rgba(13,17,23,.06)}
`
;(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {})
  const shot = async (w, h, html, out) => {
    const p = await b.newPage({ deviceScaleFactor: 2, viewport: { width: w, height: h } })
    await p.setContent(`<style>${css}</style>${html}`)
    await p.waitForTimeout(100)
    await p.locator('.b').screenshot({ path: path.join(__dirname, '..', 'images', out) })
    await p.close()
  }
  const title = `<div class="row"><img class="icon" src="${icon}"><div><h1>usage-bars</h1><div class="tag">See your Claude Code limits before you hit them</div></div></div>
    <div class="pill"><i></i>A plugin for Claude Code · not for Claude chat</div>`
  for (const theme of ['', 'dark']) {
  await shot(1280, 280, `<div class="b ${theme}" style="width:1280px;height:280px;padding:0 56px 0 64px"><div class="grid"></div><div class="fade"></div>
    <div style="position:relative;display:flex;justify-content:space-between;align-items:center;gap:40px;height:100%">
      <div class="small">${title}</div>
      <img class="card" src="${img(theme ? 'card-bare-dark.png' : 'card-bare.png')}" style="width:560px;flex-shrink:0">
    </div></div>`, theme ? 'banner-dark.png' : 'banner.png')
  }
  await shot(1280, 640, `<div class="b" style="width:1280px;height:640px;padding:72px 80px"><div class="grid"></div>
    <div style="position:relative">${title}</div>
    <img class="card" src="${img('card-bare.png')}" style="position:absolute;left:100px;bottom:70px;width:1080px">
    </div>`, 'social-preview.png')
  await b.close()
})()
