// Renders docs/images/demo.gif: node demo.js [dark|light]
const { chromium } = require('playwright')
const { execFileSync } = require('child_process')
const fs = require('fs'), path = require('path'), os = require('os')
const FPS = 15
;(async () => {
  const theme = process.argv[2] ?? 'light'
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'demo-'))
  const b = await chromium.launch()
  const p = await b.newPage({ deviceScaleFactor: 2, viewport: { width: 1100, height: 900 }, timezoneId: 'America/New_York' })
  await p.goto('file://' + path.resolve(__dirname, 'demo.html'))
  await p.evaluate(t => window.setup(t), theme)
  const end = await p.evaluate(() => window.END)
  const stage = p.locator('.stage')
  for (let i = 0; i <= end * FPS; i++) {
    await p.evaluate(t => window.setFrame(t), i / FPS)
    await stage.screenshot({ path: path.join(dir, `f${String(i).padStart(4, '0')}.png`) })
  }
  await b.close()
  const out = path.join(__dirname, '..', 'images', theme === 'light' ? 'demo.gif' : 'demo-dark.gif')
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(dir, 'f%04d.png'),
    '-vf', 'split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle', out])
  console.log(out, (fs.statSync(out).size / 1e6).toFixed(2) + ' MB')
})()
