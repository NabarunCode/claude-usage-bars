<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/banner-dark.png">
    <img src="docs/images/banner.png" alt="usage-bars: see your Claude Code limits before you hit them. A plugin for Claude Code, not for Claude chat." width="100%">
  </picture>
</p>

<p align="center">
  <a href="https://code.claude.com/docs/en/plugins"><img alt="Claude Code plugin" src="docs/badges/claude-code.svg"></a>
  <a href="https://github.com/NabarunCode/claude-usage-bars/releases/latest"><img alt="Version 0.2.2" src="docs/badges/version.svg"></a>
  <a href="LICENSE"><img alt="MIT license" src="docs/badges/license.svg"></a>
  <a href="https://github.com/NabarunCode/claude-usage-bars/actions/workflows/check.yml"><img alt="Checks" src="https://github.com/NabarunCode/claude-usage-bars/actions/workflows/check.yml/badge.svg"></a>
</p>

<p align="center"><b>How much work you have left before a Claude Code limit stops you, with your context, 5-hour and weekly limits live above the prompt box.</b></p>

<p align="center"><a href="#quick-start"><b>Install</b></a> · <a href="#whats-new-in-02">What's new</a> · <a href="#what-it-shows">What it shows</a> · <a href="#settings">Settings</a> · <a href="#faq">FAQ</a></p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/demo-dark.gif">
    <img src="docs/images/demo.gif" alt="Animated demo: the usage card folds to one line while Claude works, the bars fill up, the headline counts down the work left before the 5-hour limit runs out, Compact now and Notify me at reset buttons appear, and a toast warns that the context is nearly at its summary point" width="100%">
  </picture>
</p>

> [!IMPORTANT]
> **For Claude Code only:** the terminal, the desktop app's **Code** tab and the VS Code extension. In cloud sessions (claude.ai/code) the card may not show; see [Where it works](#where-it-works).
> **Not for the regular Claude chat** at claude.ai or in the Claude apps.

<p align="center">The plugin makes no network calls, needs no sign-in and sends no telemetry. Its small history stays where Claude Code runs.</p>

## Why you'll want it

Claude Pro and Max plans have a rolling **5-hour limit** and a **weekly limit**, and every conversation has a **context window** that fills up. Normally you find out about each one only when you hit it, in the middle of a task.

usage-bars keeps all of them in view and tells you **whether you're using them up faster than the clock**, so you can pace a big refactor, wrap up before the context gets summarized, or start a new session at the right moment.

### One line that answers "how long can I keep going?"

The top of the card names the tracked limit that stops your work first, at your recent pace: **"About 42m of work left · at this pace the 5-hour limit runs out first · resets 11:38 AM"**. When the conversation is a reply or two from being summarized, that comes first and the limit stays beside it: **"About 1 reply until this conversation is summarized · 5-hour limit: about 1h 40m at this pace"**. When nothing is close, it says so and gets out of the way; until there are enough readings to forecast, it says that instead of promising room.

It tracks the limits Claude Code reports to plugins: the 5-hour, weekly and spend limits. Model-specific caps aren't reported yet ([anthropics/claude-code#102989](https://github.com/anthropics/claude-code/issues/102989)), so one of those can still stop you without a warning here.

Forecasts use your **recent** rate (the last 45 minutes for the 5-hour limit, the last day for the weekly one), not the average since the window opened, so a burst of heavy work shows up right away. The readings are shared by every Claude Code session on your computer, so two sessions at once don't fool it.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/card-dark.png">
  <img src="docs/images/card-ahead-of-pace.png" alt="The card. Headline: About 42m of work left, at this pace the 5-hour limit runs out first. Context 79% with a red tick where summary starts and '~9k until summary' in red with a square. 5-hour limit 81%, amber, 'full in ~42m'. Weekly 72%, amber, 'full in ~1d 13h'. Session ≈34%, its estimated share of the 5-hour limit. Buttons: Compact now, Notify me at reset, Use a lighter model. Footer: last reply used 4% of the 5-hour limit, about $0.94, took 2m 11s, a sparkline of recent replies, prompt cache warm for 1m, and This week" width="100%">
</picture>

### Buttons that show up only when they help

- **Compact now** when the context is close to the point Claude Code summarizes it. It compacts the conversation right away and tells you how many tokens it freed (if compacting is refused, it puts `/compact` in the prompt box instead).
- **Notify me at reset** when a limit is used up or about to be. You get a notification (and an optional soft chime) the moment it resets, even if you've walked away.
- **Use a lighter model** when the weekly limit is running hot on a large model. It puts `/model sonnet` in the prompt box; press Enter to switch.

### The real summary point, not a guess

The context bar has a red tick where **auto-summary actually starts** for your model and settings, and the caption counts the tokens left before it. You get a short warning at 85% and 95% of that point (at 80% and 90% of the window when auto-summary is off). When the last few replies grew the context fast, the headline says how many replies you have left.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/toast-dark.png">
  <img src="docs/images/toast.png" alt="A toast above the folded card: The 5-hour limit is 81% used. Resets 11:38 AM. At this pace the weekly limit runs out in ~1d 13h, before it resets." width="100%">
</picture>

### Your own share, even with several sessions open

The 5-hour limit is shared by every session on your account. The **Session** column counts only this session's replies, and splits a reply's share by cost with any other session that ran at the same moment. The footer shows what the **last reply** used, a sparkline of recent replies, and the **prompt cache** countdown: re-reading a large cold cache costs a lot, so you get a heads-up 30 seconds before it goes cold while you're idle.

### Your week at a glance

Click **This week ▸** (or run `/usage-bars`) for a pane with the share of the weekly limit used each day, the hours you usually work, the 7-day cost at API rates, and your costliest sessions. It's built from figures kept **on your computer only**.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/week-pane-dark.png">
  <img src="docs/images/week-pane.png" alt="The This week pane: weekly limit 63% used, about $40 of usage at API rates in the last 7 days, a bar per day showing the share of the weekly limit used, an hour-of-day heat strip, and the five costliest sessions" width="75%">
</picture>

### Out of the way while Claude works

While Claude is replying, the card folds to one line, and keeps the forecast on it when a limit is running out. Click **Show details** to open the full card for that reply; the next reply starts folded again. Prefer it smaller all the time? Pick the `line` density, or `status` to move everything into the status line.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/card-working-dark.png">
  <img src="docs/images/card-working.png" alt="The folded one-line card: Context 42%, 5h 38%, Weekly 31%, Session 9%, and a Show details button" width="100%">
</picture>

### Light, dark, narrow, and the terminal

The bars use colors that read on a light and a dark card alike, the card stacks into two columns in a narrow window or beside an open pane, and in a terminal draws its bars with box characters, pace tick and summary tick included. States also carry a shape (▲ ■), so they don't depend on telling red from green. When a column is narrow, a reset time shortens to `↻ 2h 27m` or `↻ Sat` instead of being cut off.

Every button has a key. Press `ctrl+x` then `tab` to move to the card, then:

- `w` This week · `d` show or fold details
- `c` Compact now · `m` use a lighter model
- `n` Notify me at reset · `x` cancel it

The week pane takes the keyboard when you open it with `/usage-bars`, and `Esc` closes it.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/card-narrow-dark.png">
  <img src="docs/images/card-narrow.png" alt="The card in a narrow window, stacked into two columns: Plenty of room: at this pace no limit runs out before it resets. Context 42%, 5-hour limit 38%, Weekly limit 31%, Session ≈9%" width="60%">
</picture>

<img src="docs/images/terminal.png" alt="The card in a dark terminal, bars drawn as lines of heavy box characters with the pace and summary ticks" width="100%">

<sub>All images use sample figures.</sub>

## Quick start

**You need:** Claude Code on Windows, macOS or Linux, and git. The 5-hour and weekly bars need a Claude Pro or Max plan; with an API key you get context, session and cost.

**Already have Claude Code?** Run these two commands:

```
claude plugin marketplace add NabarunCode/claude-usage-bars
claude plugin install usage-bars@claude-usage-bars --scope user
```

`--scope user` makes the card show in every session on your computer, not just in one folder.

**New to Claude Code, or rather paste one line?** The installer checks for Claude Code (installing it if missing) and git, then runs the same two commands. Read it first if you like: [install.ps1](install.ps1), [install.sh](install.sh).

- **Windows:** open **PowerShell** (press the Windows key, type `PowerShell`, press Enter), paste this line and press Enter:

  ```powershell
  irm https://raw.githubusercontent.com/NabarunCode/claude-usage-bars/main/install.ps1 | iex
  ```

- **macOS / Linux:** open a terminal, paste this line and press Enter:

  ```bash
  curl -fsSL https://raw.githubusercontent.com/NabarunCode/claude-usage-bars/main/install.sh | bash
  ```

Then **close and reopen Claude Code** (or start a new session). The card appears above the prompt box. The 5-hour and weekly bars join after your first reply, the forecast sharpens over your first few replies, and This week fills in over a day or two.

## What it shows

- **Headline:** the work left before the first tracked limit runs out at your recent pace (with the summary first when it's a reply or two away), that there's plenty of room, or that there aren't enough readings yet to say.
- **Context:** how full the context window is, with a tick where auto-summary starts and the tokens left before it.
- **5-hour limit** and **Weekly limit:** how much is used, when it resets, a tick for how far through the window the clock is, and a verdict: under pace, on pace, ahead of pace, or **full in ~X** when it runs out before it resets.
- **Spend limit:** shown when your account has one.
- **Session:** how long this session has run, an estimate (`≈`) of its own share of the 5-hour limit, and an estimated cost at API rates (marked `?` when a model's price is unknown). See [How exact is the Session figure?](#faq)
- **The marks on a bar:** `┃` shows how much of the window has passed (a bar ahead of it is using the limit faster than time goes by), and `┊` on the context bar marks where auto-summary starts. The week pane says the same at the bottom.
- **Footer:** what the last reply used, a sparkline of recent replies, and the prompt-cache countdown.


## Where it works

What has been checked by hand, and what Claude Code's docs say about the rest. Every change also has to pass the plugin's automated tests and Anthropic's plugin validator, on Linux.

| Where you run Claude Code | The card |
|---|---|
| Terminal on Linux | Shows. Checked by hand in a real session for 0.2.0 and 0.2.2 |
| Terminal on Windows | Shows. The installer was checked by hand; the card not yet |
| Terminal on macOS | Shows. Not checked by hand yet |
| Desktop app, **Code** tab (local) | Shows. Not checked by hand yet |
| VS Code extension | Shows from extension 2.1.299. Not checked by hand yet |
| Cloud session (claude.ai/code, mobile app) | [Not in every session](https://code.claude.com/docs/en/plugins/mods/overview#where-mods-run). Not checked by hand yet |
| Remote Control from claude.ai or the mobile app | Shows in the terminal on your computer, not in the app |
| Desktop over WSL or SSH, `claude -p`, Agent SDK | Doesn't show |

Tried it somewhere not checked yet? [Tell us how it went](https://github.com/NabarunCode/claude-usage-bars/issues).

## Settings

Open `/plugin`, choose **usage-bars**, and change any of these. They apply at once.

| Setting | Default | What it does |
|---|---|---|
| Card size | `card` | `card`: the full card. `line`: one line. `status`: no card, a short entry in the status line. |
| Language | `auto` | English, Español, Français, Deutsch, Português, 日本語, 中文. `auto` follows your system. |
| Clock | `auto` | `auto` follows your system. `12h` or `24h` sets how reset times are written. |
| Limit alert at (%) | `80` | A toast when the 5-hour, weekly or spend limit reaches this %, then at 95% and 100%, said once across all your sessions. `0` keeps only the 95% and 100% alerts. 1 to 100. |
| Limit alerts | on | Off: no toasts about plan limits at all. The card and the headline still show everything. |
| Show cost estimates | on | API-rate estimates on the card and in the week pane. |
| Prompt-cache warning | on | Heads-up 30 seconds before a large prompt cache goes cold while you're idle. |
| Chime at reset | off | A soft chime when a limit you asked about resets. |

## More ways to install

<details>
<summary><b>Step by step, with screenshots</b></summary>

<br>

Follow these steps once on each computer. The screenshots show what each step prints when it works; your prompt will show your own folder.

**Step 1. Check for the Claude Code command-line tool.** The desktop app does not install it. Run `claude --version`. If it prints a version number, go to step 2.

![claude --version prints a version number](docs/images/1-check-cli.png)

If it fails, install the tool, then open a new terminal so `claude` is found:

- Windows (PowerShell): `irm https://claude.ai/install.ps1 | iex`
- macOS or Linux: `curl -fsSL https://claude.ai/install.sh | bash`

**Step 2. Check for git.** Claude Code downloads the plugin with git, so run `git --version`. If it fails, install git from [git-scm.com](https://git-scm.com/downloads) (on Windows: `winget install Git.Git`).

**Step 3. Add this repository as a plugin marketplace.**

```
claude plugin marketplace add NabarunCode/claude-usage-bars
```

It ends with `Successfully added marketplace`:

![Output of claude plugin marketplace add, ending with Successfully added marketplace](docs/images/2-add-marketplace.png)

**Step 4. Install the plugin for every session on this computer.**

```
claude plugin install usage-bars@claude-usage-bars --scope user
```

![Output of claude plugin install, ending with Successfully installed plugin (scope: user)](docs/images/3-install-plugin.png)

**Step 5. Check it.** Run `claude plugin list`. `usage-bars@claude-usage-bars` should show `Scope: user` and `Status: enabled`:

![claude plugin list showing usage-bars with Scope: user and Status: enabled](docs/images/4-verify.png)

**Step 6. Close and reopen Claude Code.** The card appears above the prompt box. In a session that was already open, you can run `/reload-plugins` instead.

</details>

<details>
<summary><b>Claude desktop app (Code tab)</b></summary>

<br>

The easy way: run the Quick start installer above, then close and reopen the desktop app. A local session in the Code tab loads the plugins installed for your user on that computer.

Or, from inside the app: click **+** next to the prompt box, choose **Plugins**, **Add marketplace**, enter `NabarunCode/claude-usage-bars`, then add the **usage-bars** plugin.

</details>

<details>
<summary><b>Cloud sessions (claude.ai/code and the mobile app)</b></summary>

<br>

A cloud session starts in a fresh container, so plugins installed on your own computer don't carry over. To load the plugin in new cloud sessions, add it to your claude.ai account at [claude.ai/customize/plugins](https://claude.ai/customize/plugins): choose **Add marketplace**, enter `NabarunCode/claude-usage-bars`, then add **usage-bars** and start a new session.

Anthropic's docs say a plugin's hooks run in a cloud session but what it draws [doesn't show in every session](https://code.claude.com/docs/en/plugins/mods/overview#where-mods-run), so the card may not appear there. For a card you can count on, use the terminal or the desktop app.

</details>

<details>
<summary><b>Install from a downloaded copy</b></summary>

<br>

Download this repository ([ZIP](https://github.com/NabarunCode/claude-usage-bars/archive/refs/heads/main.zip)) and unzip it. Then double-click `install.cmd` on Windows, or run `bash install.sh` on macOS and Linux. The script still downloads the plugin from GitHub.

To install straight from the unzipped folder instead, run `claude plugin marketplace add <path to the folder>` and then the install command from the Quick start. Claude Code then reads the plugin from that folder, so don't delete or move it.

</details>

## What's new in 0.2

- **A headline** that says how much work is left before the first limit runs out at your recent pace.
- **Buttons** that show up only when they help: Compact now, Notify me at reset, Use a lighter model.
- **This week** pane, a prompt-cache countdown, limit alerts, a spend-limit bar, keys for every button, and settings in 7 languages.

On 0.1? Run the Quick start installer again, or update by hand below. Every change is in the [changelog](CHANGELOG.md).

## Updating

Run the Quick start installer again, then close and reopen Claude Code. Or by hand:

```
claude plugin marketplace update claude-usage-bars
claude plugin update usage-bars@claude-usage-bars
```

Updates arrive as soon as a new version reaches the main branch. Each one is listed under [Releases](https://github.com/NabarunCode/claude-usage-bars/releases) and in the [changelog](CHANGELOG.md).

## Turn off or uninstall

To hide the card for a while: `claude plugin disable usage-bars@claude-usage-bars` (and `enable` to bring it back).

To remove it:

```
claude plugin uninstall usage-bars@claude-usage-bars
claude plugin marketplace remove claude-usage-bars
```

## FAQ

**I installed it but I don't see the card.**<br>
Close and reopen Claude Code, or run `/reload-plugins` in an open session. Then run `claude plugin list` and check that `usage-bars@claude-usage-bars` shows `Scope: user` and `Status: enabled`. If it does and there's still no card, update Claude Code with `claude update`.

**Why no 5-hour or weekly bar?**<br>
Those bars appear only when Claude Code reports plan limits, which come with Claude Pro and Max plans. In a new session they appear after the first reply. Without a plan (for example, with an API key) the card shows context, session and cost only.

**Does it use up my tokens or limits?**<br>
No. It never sends anything to Claude. It reads figures Claude Code already has.

**Does it send my data anywhere?**<br>
The plugin itself doesn't: it makes no network requests and needs no sign-in or API key. It keeps a small history (limit readings, daily cost, folder names of recent sessions) in the plugin's own store where Claude Code runs, for forecasts and the week pane. That is your computer, or the cloud container in a cloud session. Claude Code's own traffic to Anthropic is unchanged.

**How exact is the Session figure?**<br>
It's an estimate, marked `≈`. Claude Code reports the 5-hour figure for the whole account, so usage-bars measures how it moved during each of this session's replies and splits that by cost with other sessions on the same computer. A reply that overlapped one still running in another session can't be split fairly, so it isn't counted and the caption says some replies were left out. Use on claude.ai or another computer moves the same account figure, so treat it as a guide.

**Are the costs what I'm billed?**<br>
No. They're estimates at API rates, useful for comparing sessions and replies. On a Pro or Max plan you aren't billed per token.

**Is it made by Anthropic?**<br>
No. usage-bars is an independent community project. It is not made, endorsed or supported by Anthropic.

## Contributing

Bug reports, ideas and pull requests are welcome: [open an issue](https://github.com/NabarunCode/claude-usage-bars/issues) or see [CONTRIBUTING.md](CONTRIBUTING.md). If usage-bars saves you from a surprise limit, a star helps other people find it.

---

<sub>[MIT License](LICENSE). usage-bars is an independent community project. It is not made, endorsed or supported by Anthropic. Claude and Claude Code are trademarks of Anthropic, PBC.</sub>
