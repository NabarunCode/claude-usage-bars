<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/banner-dark.png">
    <img src="docs/images/banner.png" alt="usage-bars: see your Claude Code limits before you hit them. A plugin for Claude Code, not for Claude chat." width="100%">
  </picture>
</p>

<p align="center">
  <a href="https://code.claude.com/docs/en/plugins"><img alt="Claude Code plugin" src="docs/badges/claude-code.svg"></a>
  <a href=".claude-plugin/plugin.json"><img alt="Version 0.1.0" src="docs/badges/version.svg"></a>
  <a href="#-quick-start"><img alt="Windows, macOS, Linux" src="docs/badges/platforms.svg"></a>
  <a href="LICENSE"><img alt="MIT license" src="docs/badges/license.svg"></a>
</p>

<h3 align="center">Your context window, 5-hour limit, weekly limit and session cost,<br>live, right above the prompt box.</h3>

> [!IMPORTANT]
> **This is a plugin for Claude Code**, the coding agent you run in a terminal or in the desktop app's **Code** tab.
> **It does not work in Claude chat** (claude.ai or the chat in the Claude apps).

<p align="center">
  <img src="docs/images/demo.gif" alt="Animated demo: the usage card folds to one line while Claude works, the bars fill up, the 5-hour limit turns amber with a 'full in ~49m' forecast, and a toast warns that the context is 80% full" width="100%">
</p>

## ✨ Why you'll want it

Claude Code plans have a rolling **5-hour limit** and a **weekly limit**, and every chat has a **context window** that fills up. Normally you find out about each one only when you hit it, in the middle of a task.

usage-bars keeps all of them in view and tells you **whether you're burning through them faster than the clock**, so you can pace a big refactor, wrap up before the context gets summarized, or start a new session at the right moment.

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>📈 Pace forecasts</h3>
      Each limit has a tick for how far through the window the clock is. Get ahead of it and the caption turns amber and tells you when you'll run out.
      <br><br><img src="docs/images/card-ahead-of-pace.png" alt="The card with the 5-hour limit at 81% and the caption 'full in ~31m'">
    </td>
    <td width="50%" valign="top">
      <h3>🧘 Out of the way while Claude works</h3>
      While Claude is replying, the card folds to a single line with the same numbers. One click opens the full view.
      <br><br><img src="docs/images/card-working.png" alt="The folded one-line card: Context 42%, 5h 58%, Weekly 31%, Session 18%">
    </td>
  </tr>
</table>

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>⚠️ Context warnings</h3>
      A toast pops up when the context passes <b>80%</b> and again at <b>90%</b>, before older parts of the chat get summarized. Bars go <b>green → amber at 70% → red at 90%</b>.
      <br><br><img src="docs/images/toast.png" alt="A warning toast above the card: Context is 86% full. Older parts of this chat get summarized soon">
    </td>
    <td width="50%" valign="top">
      <h3>🖥️ Works in the terminal too</h3>
      In a terminal session the same card is drawn with box-drawing characters, pace tick included.
      <br><br><img src="docs/images/terminal.png" alt="The card in a dark terminal, with bars drawn as lines of heavy box characters">
    </td>
  </tr>
</table>

## 🚀 Quick start

One command installs the plugin for every Claude Code session on your computer, and installs Claude Code itself if it's missing. Run it again any time to update.

**Windows** (PowerShell)

```powershell
irm https://raw.githubusercontent.com/NabarunCode/claude-usage-bars/main/install.ps1 | iex
```

**macOS / Linux**

```bash
curl -fsSL https://raw.githubusercontent.com/NabarunCode/claude-usage-bars/main/install.sh | bash
```

Then **start a new Claude Code session**, and the card appears above the prompt box. 🎉

Prefer to do it by hand? Two commands:

```
claude plugin marketplace add NabarunCode/claude-usage-bars
claude plugin install usage-bars@claude-usage-bars --scope user
```

## 📊 What it shows

| Bar | What it tells you |
|---|---|
| **Context** | How full the context window is, in tokens. |
| **5-hour limit** | How much of the rolling 5-hour limit is used, when it resets, and whether you're under, on or ahead of pace. |
| **Weekly limit** | How much of the weekly limit is used, the day and time it resets, and your pace. |
| **Session** | How long this session has run, its own share of the 5-hour limit, and an estimated API-rate cost. |
| **Last reply** | What the last finished reply used: share of the 5-hour limit, estimated cost and time taken. |

Costs are local estimates at API rates, not billing figures.

## 📦 More ways to install

The card appears in every new session only once the plugin is **installed at the user scope** on the computer that runs the session. A copy loaded with `--plugin-dir` lasts for one session only, which is the usual reason a new session shows no card.

<details>
<summary><b>Step by step, with screenshots</b></summary>

<br>

Follow these steps once on each computer. The screenshots show what each step prints when it works. They were taken from a real install; your prompt will show your own folder.

**Step 1. Check for the Claude Code command-line tool.** The desktop app does not install it. Run `claude --version`. If it prints a version number, go to step 2.

![claude --version prints a version number](docs/images/1-check-cli.png)

If it fails, install the tool, then open a new terminal so `claude` is on your PATH:

- Windows (PowerShell): `irm https://claude.ai/install.ps1 | iex`
- macOS or Linux: `curl -fsSL https://claude.ai/install.sh | bash`

**Step 2. Check for git.** Claude Code fetches the plugin with git, so run `git --version`. If it fails, install git from [git-scm.com](https://git-scm.com/downloads) (on Windows: `winget install Git.Git`).

**Step 3. Add this repository as a plugin marketplace.**

```
claude plugin marketplace add NabarunCode/claude-usage-bars
```

It ends with `Successfully added marketplace`:

![Output of claude plugin marketplace add, ending with Successfully added marketplace](docs/images/2-add-marketplace.png)

**Step 4. Install the plugin at the user scope.** The user scope is what makes the bar load in every new session. The project and local scopes only load in one folder.

```
claude plugin install usage-bars@claude-usage-bars --scope user
```

![Output of claude plugin install, ending with Successfully installed plugin (scope: user)](docs/images/3-install-plugin.png)

**Step 5. Check it.** Run `claude plugin list`. `usage-bars@claude-usage-bars` should show `Scope: user` and `Status: enabled`:

![claude plugin list showing usage-bars with Scope: user and Status: enabled](docs/images/4-verify.png)

**Step 6. Start a new session.** The bar appears above the prompt box. In a session that was already open, run `/reload-plugins`.

You can also install from inside a terminal session: run `/plugin install usage-bars --marketplace NabarunCode/claude-usage-bars`, answer `y` to add the marketplace, and pick the **user** scope.

</details>

<details>
<summary><b>Claude desktop app (Code tab)</b></summary>

<br>

A local session in the desktop app loads the plugins installed at the user scope on that computer, so the terminal steps above cover it. `/plugin` does not run inside the desktop app, so install the command-line tool as above, run the two `claude plugin` commands from a terminal (PowerShell on Windows), then start a new session in the app. You can also click + next to the prompt box, then Plugins, Add marketplace with `NabarunCode/claude-usage-bars`, then Add plugin.

</details>

<details>
<summary><b>Cloud sessions (claude.ai/code, the mobile app, projects)</b></summary>

<br>

A cloud session runs in a fresh container, so nothing installed in an earlier session's `~/.claude` is there. Two ways to have it in every new cloud session:

- **Environment setup script** (every session on that environment): open the cloud environment's settings and add these lines to its setup script:

  ```
  claude plugin marketplace add NabarunCode/claude-usage-bars
  claude plugin install usage-bars@claude-usage-bars --scope user
  ```

  The environment needs network access to github.com.

- **Per repository** (every session that works in that repository): commit this to the repository's `.claude/settings.json`:

  ```json
  {
    "extraKnownMarketplaces": {
      "claude-usage-bars": { "source": { "source": "github", "repo": "NabarunCode/claude-usage-bars" } }
    },
    "enabledPlugins": { "usage-bars@claude-usage-bars": true }
  }
  ```

</details>

<details>
<summary><b>Install from a downloaded copy</b></summary>

<br>

Download this repository (the green **Code** button, then **Download ZIP**) and unzip it. Then double-click `install.cmd` on Windows, or run `bash install.sh` on macOS and Linux.

</details>

## 🔄 Updating

`claude plugin update usage-bars@claude-usage-bars`, then `/reload-plugins` or a new session. An installed plugin runs the copy made at install, so a new commit here reaches a machine only after an update.

## 🗑️ Uninstall

```
claude plugin uninstall usage-bars@claude-usage-bars
claude plugin marketplace remove claude-usage-bars
```

## ❓ FAQ

**Does it work in Claude chat (claude.ai, or the chat in the Claude apps)?**<br>
No. It's a Claude Code plugin, and only Claude Code loads plugins. Claude Code runs in a terminal, in the desktop app's Code tab, and in cloud sessions at claude.ai/code.

**I installed it but I don't see the card.**<br>
Start a *new* session, or run `/reload-plugins` in an open one. Then run `claude plugin list` and check that `usage-bars@claude-usage-bars` shows `Scope: user` and `Status: enabled`. If it does and there's still no card, update Claude Code with `claude update`: the card needs a recent version.

**Does it send my data anywhere?**<br>
No. It makes no network requests. It reads the usage figures Claude Code already has and keeps its own state inside the session.

**Why no 5-hour or weekly bar?**<br>
Those bars appear only when Claude Code reports plan limits, which come with Claude subscription plans. Without them (for example, when you use an API key) the card shows context and session only.

**Are the costs what I'm billed?**<br>
No. They're estimates at API rates, useful for comparing sessions and replies. On a subscription you aren't billed per token.

## 🤝 Contributing

Bug reports, ideas and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). If usage-bars saves you from a surprise limit, a ⭐ helps other people find it.

## 📄 License

[MIT](LICENSE)
