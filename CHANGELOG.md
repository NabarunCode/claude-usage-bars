# Changelog

## [0.2.2] (2026-12-04)

A reliability release after an outside review. No new bars.

- **The headline no longer hides a summary that's one reply away.** Before, a 5-hour limit forecast 100 minutes off took the headline even when the conversation was about to be summarized. Now, when the summary is a reply or two away it comes first and the limit forecast stays beside it.
- **No "plenty of room" without a forecast.** Early in a window, before there are enough readings to forecast, the headline says so instead of promising room.
- **The Session share can't add up to more than the account used.** Two sessions replying at once could claim more points between them than the 5-hour figure moved, because the first to finish took the whole change. A reply that overlaps one still running in another session now claims nothing, and the caption says some replies were left out. The figure is marked `≈`, as an estimate, and the README says how it is worked out.
- README: the two install commands come first, a new **Where it works** table says what has been checked by hand, the cloud section says the card may not show in every cloud session, and the privacy line says what's actually true: the plugin makes no network calls, and its history stays where Claude Code runs.

## [0.2.1] (2026-12-03)

- Every message is now translated in all seven languages. Before, a dozen (the busy-limit headline, the reset caption, "took", the Compact now and reset toasts, the empty week chart) fell back to English. A test now checks that no language misses a message.
- The Limit alert setting says it also covers the spend limit.

## [0.2.0] (2026-12-03)

Reviewed before release by a board and tested in a real Claude Code terminal.

**New**

- A headline that says how much work is left before the first limit runs out at your recent pace, or that there's plenty of room.
- Buttons that appear only when they help: **Compact now** (compacts at once and shows the tokens freed), **Notify me at reset** (a notification, and an optional chime, when the limit resets), and **Use a lighter model** when the weekly limit runs hot on a large model.
- **This week** pane (button on the card, or `/usage-bars`): the share of the weekly limit used each day, the hours you work, 7-day cost at API rates and your costliest sessions, kept on your computer only.
- Prompt-cache countdown in the footer, and a heads-up 30 seconds before a large cache goes cold while you're idle.
- A sparkline of recent replies, and a "fresh start" toast when a busy limit resets.
- Spend-limit bar for accounts that have one.
- Toasts when the 5-hour or weekly limit reaches 80% (adjustable), 95% and 100%, and once a window when the forecast says it runs out before it resets.
- Settings: card size (card, one line, or the status line), language (English, Spanish, French, German, Portuguese, Japanese, Chinese), 12/24-hour clock, alert level, cost on or off, cache warning, chime.

**More accurate**

- The context bar marks where auto-summary really starts for your model and settings, and counts the tokens left before it. Warnings come at 85% and 95% of that point.
- Forecasts use your recent rate (last 45 minutes for the 5-hour limit, last day for the weekly one) instead of the average since the window opened, and readings are shared by every session on the computer.
- The Session column counts this session's own replies only, and shares a reply's points with other sessions that ran at the same time.
- A new 5-hour window is detected even when the reset time shifts by a few minutes.
- A prompt sent while Claude is still replying no longer splits the reply's figures in two.
- Reset times follow your locale and clock setting; costs from a model with no known price are marked `?`.
- After a reset the card says the figure updates after your next message, instead of saying the limit is reached.
- "Plenty of room" is never shown beside a limit at the alert level or ahead of pace.
- Limit alerts are said once across all sessions, merged into one short toast that stays 8 seconds or more.
- Timers and the reset alarm come back after the plugin reloads.

**Look**

- Bars ease to their new value, use colors that read on a light or dark card whatever the system setting, and states carry a shape (▲ ■) as well as a color.
- The card stacks into two columns in a narrow window or beside an open pane.
- In the terminal, the bars show the pace tick and the summary point too.
- A reset time shortens (`↻ 2h 27m`, `↻ Sat`) rather than being cut off in a narrow column.
- The week pane explains the bar marks and shows each day as a % of the weekly limit.

**Keyboard and settings**

- Every button has a key (`w` This week, `c` Compact now, `n` Notify, `x` cancel, `m` lighter model, `d` details), after `ctrl+x` `tab`.
- The week pane takes the keyboard when opened with `/usage-bars`; `Esc` closes it.
- **Show details** lasts for one reply; the next one starts folded again.
- New **Limit alerts** setting turns all limit toasts off while the card keeps showing everything.


## [0.1.1] (2026-12-02)

- The folded one-line view now uses the same colors as the bars: red at 90% and over, and no amber below 70%.
- Weekly forecasts round correctly ("2d" for 47 hours, not "1d 24h"; "2d" for 60 hours, not "3d").
- Without 5-hour data, the Session column no longer draws an empty bar.
- Context warnings say "conversation" instead of "chat".
- The plugin now lives in `plugins/usage-bars/`, so an install copies about 0.2 MB instead of the whole repository.
- Installers: clearer errors when the Claude Code download fails, and the Windows installer no longer leaves variables in your PowerShell session.

## [0.1.0] (2026-12-02)

First release.

- Card above the prompt with context, 5-hour limit, weekly limit and session usage.
- Pace tick on each limit bar, with an under / on / ahead-of-pace verdict and a forecast of when the limit runs out.
- Last reply line: share of the 5-hour limit, estimated cost and time.
- Folds to one line while Claude is replying.
- Toasts when context passes 80% and 90%.
- One-step installers for Windows, macOS and Linux.

[0.2.1]: https://github.com/NabarunCode/claude-usage-bars/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/NabarunCode/claude-usage-bars/compare/v0.1.1...v0.2.0
[0.1.1]: https://github.com/NabarunCode/claude-usage-bars/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/NabarunCode/claude-usage-bars/releases/tag/v0.1.0
