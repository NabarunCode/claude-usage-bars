<div align="center">

# usage-bars

**See your Claude Code limits before you hit them.**

A Claude Code plugin that puts your context window, 5-hour limit, weekly limit and session cost in a small card right above the prompt box.

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Version](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FNabarunCode%2Fclaude-usage-bars%2Fmain%2F.claude-plugin%2Fplugin.json&query=%24.version&label=version&color=3fb950)](.claude-plugin/plugin.json)
[![Claude Code plugin](https://img.shields.io/badge/Claude%20Code-plugin-D97757)](https://code.claude.com/docs/en/plugins)
[![Platforms](https://img.shields.io/badge/platforms-Windows%20%7C%20macOS%20%7C%20Linux-lightgrey)](#install)
[![Stars](https://img.shields.io/github/stars/NabarunCode/claude-usage-bars?style=flat&color=yellow)](https://github.com/NabarunCode/claude-usage-bars/stargazers)

<picture>
  <source media="(prefers-color-scheme: light)" srcset="docs/images/hero-light.png">
  <img alt="The usage-bars card above the Claude Code prompt: Context 42%, 5-hour limit 58% on pace, Weekly limit 31% under pace, Session 18% of the 5-hour limit" src="docs/images/hero-dark.png" width="860">
</picture>

[Install](#install) · [What it shows](#what-it-shows) · [Updating](#updating) · [Contributing](CONTRIBUTING.md)

</div>

## Why

Claude Code plans have a rolling 5-hour limit and a weekly limit, and every chat has a context window that fills up. You usually find out about any of them only when you run into it. usage-bars keeps all three on screen, tells you whether you are using them faster than the clock, and warns you before the context window starts getting summarized.

## What it shows

| | |
|---|---|
| **Context** | How full the context window is, in tokens. A toast warns at 80% and again at 90%. |
| **5-hour limit** | How much of the rolling 5-hour limit is used and when it resets. |
| **Weekly limit** | How much of the weekly limit is used and the day and time it resets. |
| **Session** | How long this session has run, its own share of the 5-hour limit, and an estimated API-rate cost. |
| **Last reply** | What the last finished reply used: share of the 5-hour limit, estimated cost and time taken. |

Each limit bar has a **pace tick** showing how far through the window the clock is. The caption says whether you are **under pace**, **on pace**, or ahead of it, and when you are ahead it forecasts when the limit runs out at your current rate:

![The card when usage runs hot: context 86% in amber, 5-hour limit 81% with the caption "full in ~31m"](docs/images/card-ahead-of-pace.png)

Bars turn amber at 70% and red at 90%. While Claude is replying, the card folds to one line so it stays out of the way, with a button to open the details:

![The folded one-line card while Claude is replying: Context 42%, 5h 58%, Weekly 31%, Session 18%, 1h 24m, and a Show details button](docs/images/card-working.png)

In a terminal session the same card is drawn with box-drawing characters:

![The card in a terminal, with bars drawn as lines of heavy box characters and the pace tick as a vertical bar](docs/images/terminal.png)

Costs are local estimates at API rates, not billing figures. The screenshots are rendered from the plugin's own code with sample figures; [docs/render](docs/render) has the script that makes them.

## Install

The bar shows in every new session only once the plugin is **installed at the user scope** on the machine that runs the session. A copy loaded with `--plugin-dir`, or a mod written during a Claude session, lasts for that one session only, which is the usual reason a new session shows no bar.

### Quick install

One command does all the steps below: it installs the Claude Code command-line tool if it is missing, installs the plugin at the user scope, and checks it. Run it again at any time to update to the latest version.

**Windows** (PowerShell):

```powershell
irm https://raw.githubusercontent.com/NabarunCode/claude-usage-bars/main/install.ps1 | iex
```

**macOS or Linux:**

```bash
curl -fsSL https://raw.githubusercontent.com/NabarunCode/claude-usage-bars/main/install.sh | bash
```

Prefer to read the script first? Download this repository (the green **Code** button, then **Download ZIP**) and run `install.cmd` on Windows (double-click it) or `bash install.sh` on macOS and Linux.

Then start a new Claude Code session.

### Step by step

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

### Desktop app (Code tab)

A local session in the desktop app loads the plugins installed at the user scope on that computer, so the terminal steps above cover it. `/plugin` does not run inside the desktop app, so install the command-line tool as above, run the two `claude plugin` commands from a terminal (PowerShell on Windows), then start a new session in the app. You can also click + next to the prompt box, then Plugins, Add marketplace with `NabarunCode/claude-usage-bars`, then Add plugin.

### Cloud sessions (claude.ai/code, the mobile app, projects)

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

## Updating

`claude plugin update usage-bars@claude-usage-bars`, then `/reload-plugins` or a new session. An installed plugin runs the copy made at install, so a new commit here reaches a machine only after an update.

## Uninstall

```
claude plugin uninstall usage-bars@claude-usage-bars
claude plugin marketplace remove claude-usage-bars
```

## Contributing

Bug reports, ideas and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
