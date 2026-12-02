<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/banner-dark.png">
    <img src="docs/images/banner.png" alt="usage-bars: see your Claude Code limits before you hit them. A plugin for Claude Code, not for Claude chat." width="100%">
  </picture>
</p>

<p align="center">
  <a href="https://code.claude.com/docs/en/plugins"><img alt="Claude Code plugin" src="docs/badges/claude-code.svg"></a>
  <a href="https://github.com/NabarunCode/claude-usage-bars/releases"><img alt="Version 0.1.1" src="docs/badges/version.svg"></a>
  <a href="LICENSE"><img alt="MIT license" src="docs/badges/license.svg"></a>
</p>

<p align="center"><b>Your context window, 5-hour limit, weekly limit and session cost, live, right above the prompt box.</b></p>

<p align="center">
  <img src="docs/images/demo.gif" alt="Animated demo: the usage card folds to one line while Claude works, the bars fill up, the 5-hour limit turns amber with a 'full in ~49m' forecast, and a toast warns that the context is 80% full" width="100%">
</p>

> [!IMPORTANT]
> **For Claude Code only:** the terminal, the desktop app's **Code** tab, and claude.ai/code.
> **Not for the regular Claude chat** at claude.ai or in the Claude apps.

## Why you'll want it

Claude Pro and Max plans have a rolling **5-hour limit** and a **weekly limit**, and every conversation has a **context window** that fills up. Normally you find out about each one only when you hit it, in the middle of a task.

usage-bars keeps all of them in view and tells you **whether you're using them up faster than the clock**, so you can pace a big refactor, wrap up before the context gets summarized, or start a new session at the right moment.

### Pace forecasts

Each limit bar has a tick for how far through its window the clock is. When you're more than 10 points ahead of it, the caption turns amber and says when you'll run out at your current rate.

<img src="docs/images/card-ahead-of-pace.png" alt="The card with the 5-hour limit at 81% and the caption 'full in ~31m'" width="100%">

### Out of the way while Claude works

While Claude is replying, the card folds to one line with the four percentages. Click **Show details** to open the full card.

<img src="docs/images/card-working.png" alt="The folded one-line card: Context 42%, 5h 58%, Weekly 31%, Session 18%, and a Show details button" width="100%">

### Context warnings

A warning pops up when the context passes **80%** and again at **90%**, before older parts of the conversation get summarized. Bars go **green, then amber at 70%, then red at 90%**.

<img src="docs/images/toast.png" alt="A warning above the card: Context is 86% full. Older parts of this conversation get summarized soon" width="100%">

### Works in the terminal too

In a terminal session the same card is drawn with box-drawing characters, pace tick included.

<img src="docs/images/terminal.png" alt="The card in a dark terminal, with bars drawn as lines of heavy box characters" width="100%">

<sub>All images use sample figures.</sub>

## Quick start

**You need:** Claude Code on Windows, macOS or Linux, and git. The installer adds Claude Code itself if it's missing.

**Windows:** open **PowerShell** (press the Windows key, type `PowerShell`, press Enter), paste this line and press Enter:

```powershell
irm https://raw.githubusercontent.com/NabarunCode/claude-usage-bars/main/install.ps1 | iex
```

**macOS / Linux:** open a terminal, paste this line and press Enter:

```bash
curl -fsSL https://raw.githubusercontent.com/NabarunCode/claude-usage-bars/main/install.sh | bash
```

When it prints `OK: usage-bars … is installed`, **close and reopen Claude Code** (or start a new session). The card appears above the prompt box.

Prefer to do it by hand? Two commands:

```
claude plugin marketplace add NabarunCode/claude-usage-bars
claude plugin install usage-bars@claude-usage-bars --scope user
```

`--scope user` makes the card show in every session on your computer, not just in one folder.

## What it shows

- **Context:** how full the context window is, in tokens.
- **5-hour limit:** how much of the rolling 5-hour limit is used, the time left until it resets, and whether you're under, on or ahead of pace.
- **Weekly limit:** how much of the weekly limit is used, when it resets (the day and time, or the hours left in the last day), and your pace.
- **Session:** how long this session has run, its own share of the 5-hour limit, and an estimated cost at API rates.
- **Last reply** (the line under the bars): what the last finished reply used: share of the 5-hour limit, estimated cost and time taken.

Costs are local estimates at API rates, not billing figures.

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

A cloud session starts in a fresh container, so plugins installed on your own computer don't carry over. To have the card in every new cloud session, add the plugin to your claude.ai account at [claude.ai/customize/plugins](https://claude.ai/customize/plugins): choose **Add marketplace**, enter `NabarunCode/claude-usage-bars`, then add **usage-bars** and start a new session.

</details>

<details>
<summary><b>Install from a downloaded copy</b></summary>

<br>

Download this repository ([ZIP](https://github.com/NabarunCode/claude-usage-bars/archive/refs/heads/main.zip)) and unzip it. Then double-click `install.cmd` on Windows, or run `bash install.sh` on macOS and Linux. The script still downloads the plugin from GitHub.

To install straight from the unzipped folder instead, run `claude plugin marketplace add <path to the folder>` and then the install command from the Quick start. Claude Code then reads the plugin from that folder, so don't delete or move it.

</details>

## Updating

Run the Quick start installer again, then close and reopen Claude Code. Or by hand:

```
claude plugin marketplace update claude-usage-bars
claude plugin update usage-bars@claude-usage-bars
```

Updates arrive when a new version is [released](https://github.com/NabarunCode/claude-usage-bars/releases).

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
Those bars appear only when Claude Code reports plan limits, which come with Claude Pro and Max plans. In a new session they appear after the first reply. Without a plan (for example, with an API key) the card shows context and session only.

**Does it use up my tokens or limits?**<br>
No. It never sends anything to Claude. It reads figures Claude Code already has.

**Does it send my data anywhere?**<br>
No. It makes no network requests and keeps its own state inside the session.

**Are the costs what I'm billed?**<br>
No. They're estimates at API rates, useful for comparing sessions and replies. On a Pro or Max plan you aren't billed per token.

**Is it made by Anthropic?**<br>
No. usage-bars is an independent community project. It is not made, endorsed or supported by Anthropic.

## Contributing

Bug reports, ideas and pull requests are welcome: [open an issue](https://github.com/NabarunCode/claude-usage-bars/issues) or see [CONTRIBUTING.md](CONTRIBUTING.md). If usage-bars saves you from a surprise limit, a star helps other people find it.

---

<sub>[MIT License](LICENSE). usage-bars is an independent community project. It is not made, endorsed or supported by Anthropic. Claude and Claude Code are trademarks of Anthropic, PBC.</sub>
