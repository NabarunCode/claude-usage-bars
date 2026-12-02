# Contributing to usage-bars

Thanks for wanting to help. Bug reports, ideas and pull requests are all welcome.

## Reporting a bug

[Open an issue](https://github.com/NabarunCode/claude-usage-bars/issues/new/choose) with:

- your OS, and whether you use the terminal, the desktop app or a cloud session;
- the output of `claude --version` and `claude plugin list`;
- what the card showed and what you expected. A screenshot helps a lot, but crop out anything private first.

## How the plugin is laid out

| Path | What it is |
|---|---|
| `.claude-plugin/marketplace.json` | Lets this repository act as its own plugin marketplace. |
| `plugins/usage-bars/` | The plugin itself. Only this folder is copied when someone installs it. |
| `plugins/usage-bars/.claude-plugin/plugin.json` | Plugin manifest: name, version, description. |
| `plugins/usage-bars/hooks/register.tsx` | All of the plugin: reads usage on session events and draws the card above the prompt. |
| `plugins/usage-bars/types/index.d.ts` | Types for the plugin's saved state. |
| `install.ps1`, `install.cmd`, `install.sh` | One-step installers for Windows and macOS/Linux. |
| `docs/render/` | Renders the README screenshots, demo GIF, banner and badges from `plugins/usage-bars/hooks/register.tsx` with sample figures. |

## Trying a change locally

1. Clone your fork.
2. Start Claude Code with your copy loaded for that one session:

   ```
   claude --plugin-dir /path/to/claude-usage-bars/plugins/usage-bars
   ```

3. After editing, run `/reload-plugins` in the session to pick up the change.

If you also have the plugin installed from the marketplace, disable it while testing (`claude plugin disable usage-bars@claude-usage-bars`) so you see only your copy.

## Updating the screenshots

If your change affects how the card looks, regenerate the README images. You need Node.js 18 or later, Python 3 with Pillow (`pip install pillow`), and `ffmpeg` on your PATH for the GIF.

```
cd docs/render
npm install        # also downloads the Chromium build Playwright needs
npm run shoot
```

This writes the PNGs, the animated `demo.gif`, the banners and the badges into `docs/`. The figures are samples set in `docs/render/shoot.js` (stills) and `docs/render/demo-scene.js` (the GIF), so no real account data ends up in the images.

## Pull requests

- Keep each pull request to one change, and say in the description what it changes and how you checked it.
- Bump `version` in `plugins/usage-bars/.claude-plugin/plugin.json` for **every** change to the files under `plugins/usage-bars/`. `claude plugin update` compares version numbers only, so without a bump nobody gets the change. Add a line to `CHANGELOG.md` and run `python3 docs/render/badges.py`, which reads the new version for the badge.
- Keep the card compact: it sits above the prompt in every session, so every extra line costs space.

By contributing you agree that your contribution is licensed under the [MIT License](LICENSE).
