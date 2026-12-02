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
| `.claude-plugin/plugin.json` | Plugin manifest: name, version, description. |
| `.claude-plugin/marketplace.json` | Lets this repository act as its own plugin marketplace. |
| `hooks/register.tsx` | All of the plugin: reads usage on session events and draws the card above the prompt. |
| `types/index.d.ts` | Types for the plugin's saved state. |
| `install.ps1`, `install.cmd`, `install.sh` | One-step installers for Windows and macOS/Linux. |
| `docs/render/` | Renders the README screenshots, demo GIF, banner and badges from `hooks/register.tsx` with sample figures. |

## Trying a change locally

1. Clone your fork.
2. Start Claude Code with your copy loaded for that one session:

   ```
   claude --plugin-dir /path/to/claude-usage-bars
   ```

3. After editing, run `/reload-plugins` in the session to pick up the change.

If you also have the plugin installed from the marketplace, disable it while testing (`claude plugin disable usage-bars@claude-usage-bars`) so you see only your copy.

## Updating the screenshots

If your change affects how the card looks, regenerate the README images:

```
cd docs/render
npm install
npm run shoot
```

This writes the PNGs, the animated `demo.gif` and the banner into `docs/images/`. The figures are samples set in `docs/render/shoot.js`, so no real account data ends up in the images.

## Pull requests

- Keep each pull request to one change, and say in the description what it changes and how you checked it.
- Bump `version` in `.claude-plugin/plugin.json` for any change users would notice, add a line to `CHANGELOG.md`, and update the version in `docs/render/badges.py` (then run `python3 docs/render/badges.py`).
- Keep the card compact: it sits above the prompt in every session, so every extra line costs space.

By contributing you agree that your contribution is licensed under the [MIT License](LICENSE).
