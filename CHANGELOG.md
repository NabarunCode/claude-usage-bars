# Changelog

## 0.1.1 (2026-12-02)

- The folded one-line view now uses the same colours as the bars: red at 90% and over, and no amber below 70%.
- Weekly forecasts round correctly ("2d" for 47 hours, not "1d 24h"; "2d" for 60 hours, not "3d").
- Without 5-hour data, the Session column no longer draws an empty bar.
- Context warnings say "conversation" instead of "chat".
- The plugin now lives in `plugins/usage-bars/`, so an install copies about 0.2 MB instead of the whole repository.
- Installers: clearer errors when the Claude Code download fails, and the Windows installer no longer leaves variables in your PowerShell session.

## 0.1.0 (2026-12-02)

First release.

- Card above the prompt with context, 5-hour limit, weekly limit and session usage.
- Pace tick on each limit bar, with an under / on / ahead-of-pace verdict and a forecast of when the limit runs out.
- Last reply line: share of the 5-hour limit, estimated cost and time.
- Folds to one line while Claude is replying.
- Toasts when context passes 80% and 90%.
- One-step installers for Windows, macOS and Linux.
