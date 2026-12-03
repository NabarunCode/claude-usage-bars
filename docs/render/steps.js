// Renders the install-step screenshots (docs/images/1-4-*.png) at one width: node steps.js
// The output text is what Claude Code prints on Windows; the version comes from plugin.json.
const { chromium } = require('playwright')
const fs = require('fs'), path = require('path')
const version = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'plugins', 'usage-bars', '.claude-plugin', 'plugin.json'), 'utf8')).version
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const ps = cmd => `<div><span class="ps">PS C:\\Users\\you&gt;</span> <span class="cmd">${esc(cmd)}</span></div>`
const ok = s => `<div class="ok">√ ${esc(s)}</div>`
const out = s => `<div>${esc(s)}</div>`
const steps = {
  '1-check-cli.png': [ps('claude --version'), out('2.1.335 (Claude Code)')],
  '2-add-marketplace.png': [ps('claude plugin marketplace add NabarunCode/claude-usage-bars'),
    out('Adding marketplace…'), out('Cloning via HTTPS: https://github.com/NabarunCode/claude-usage-bars.git'),
    out('Clone complete, validating marketplace…'), ok('Successfully added marketplace: claude-usage-bars (declared in user settings)')],
  '3-install-plugin.png': [ps('claude plugin install usage-bars@claude-usage-bars --scope user'),
    out('Installing plugin "usage-bars@claude-usage-bars"…'), ok('Successfully installed plugin: usage-bars@claude-usage-bars (scope: user)')],
  '4-verify.png': [ps('claude plugin list'), out('Installed plugins:'), '<br>',
    out('  > usage-bars@claude-usage-bars'), out(`    Version: ${version}`),
    `<div>    <mark>Scope: user</mark></div>`, `<div>    <mark>Status: <span class="okc">√ enabled</span></mark></div>`],
}
const css = `body{margin:0;background:transparent}
.t{width:820px;background:#0c0c0c;border-radius:10px;overflow:hidden;font:14px/1.75 'DejaVu Sans Mono',monospace;color:#cccccc}
.bar{background:#2b2b2b;color:#ddd;font:13px Inter,sans-serif;padding:9px 14px}
.body{padding:12px 16px 14px;white-space:pre-wrap}
.ps{color:#61afef}.cmd{color:#fff}.ok,.okc{color:#3fb950}mark{background:#3a3a1e;color:inherit}`
;(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {})
  const p = await b.newPage({ deviceScaleFactor: 2, viewport: { width: 900, height: 600 } })
  for (const [file, lines] of Object.entries(steps)) {
    await p.setContent(`<style>${css}</style><div class="t"><div class="bar">Terminal</div><div class="body">${lines.join('')}</div></div>`)
    await p.locator('.t').screenshot({ path: path.join(__dirname, '..', 'images', file), omitBackground: true })
  }
  await b.close()
})()
