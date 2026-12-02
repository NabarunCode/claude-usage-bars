# usage-bars

A Claude Code mod that shows a card above the prompt box with your usage at a glance:

- **Context**: how full the context window is, in tokens.
- **5-hour limit** and **Weekly limit**: how much of each plan limit is used, when it resets, and a pace tick showing how far through the window you are. The caption says whether you are under, on or ahead of pace, and forecasts when the limit runs out if you are ahead.
- **Session**: how long the session has run, its share of the 5-hour limit, and an estimated API-rate cost.
- **Last reply**: what the last finished reply used.

While Claude is replying, the card folds to one line, with a button to show the details. A toast warns when context passes 80% and again at 90%.

Costs are local estimates, not billing figures.

## Install

The bar shows in every new session only once the plugin is **installed at the user scope** on the machine that runs the session. A copy loaded with `--plugin-dir`, or a mod written during a Claude session, lasts for that one session only, which is the usual reason a new session shows no bar.

You need the Claude Code command-line tool (`claude`). The desktop app does not install it. If `claude --version` fails, install it:

- Windows (PowerShell): `irm https://claude.ai/install.ps1 | iex`
- macOS or Linux: `curl -fsSL https://claude.ai/install.sh | bash`

Then open a new terminal so `claude` is on your PATH.

This repository is private, so first give the machine a git credential for github.com that can read it (an SSH key, or `gh auth login` then `gh auth setup-git`). Without one the install fails: it never prompts for a password.

### Terminal (macOS, Linux, Windows)

From a shell, once:

```
claude plugin marketplace add NabarunCode/claude-usage-bars
claude plugin install usage-bars@claude-usage-bars --scope user
```

Or at the prompt of a terminal session: `/plugin install usage-bars --marketplace NabarunCode/claude-usage-bars`, answer `y` to add the marketplace, and pick the **user** scope (the project and local scopes only load in that one folder).

Check it with `claude plugin list`: `usage-bars@claude-usage-bars` should say `Scope: user` and `Status: enabled`. Then start a new session. In a session that was already open, run `/reload-plugins`.

### Desktop app (Code tab)

A local session in the desktop app loads the plugins installed at the user scope on that computer, so the terminal steps above cover it. `/plugin` does not run inside the desktop app, so install the command-line tool as above, run the two `claude plugin` commands from a terminal (PowerShell on Windows), then start a new session in the app. You can also click + next to the prompt box, then Plugins, Add marketplace with `NabarunCode/claude-usage-bars`, then Add plugin; that needs the same git credential.

### Cloud sessions (claude.ai/code, the mobile app, projects)

A cloud session runs in a fresh container, so nothing installed in an earlier session's `~/.claude` is there. Two ways to have it in every new cloud session:

- **Environment setup script** (every session on that environment): open the cloud environment's settings and add these lines to its setup script:

  ```
  claude plugin marketplace add NabarunCode/claude-usage-bars
  claude plugin install usage-bars@claude-usage-bars --scope user
  ```

  The environment needs network access to github.com and read access to this repository.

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
