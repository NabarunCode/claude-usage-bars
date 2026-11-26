# usage-bars

A Claude Code mod that shows a card above the prompt box with your usage at a glance:

- **Context**: how full the context window is, in tokens.
- **5-hour limit** and **Weekly limit**: how much of each plan limit is used, when it resets, and a pace tick showing how far through the window you are. The caption says whether you are under, on or ahead of pace, and forecasts when the limit runs out if you are ahead.
- **Session**: how long the session has run, its share of the 5-hour limit, and an estimated API-rate cost.
- **Last reply**: what the last finished reply used.

While Claude is replying, the card folds to one line, with a button to show the details. A toast warns when context passes 80% and again at 90%.

Costs are local estimates, not billing figures.

## Install

At the prompt of a terminal session:

```
/plugin install usage-bars --marketplace NabarunCode/claude-usage-bars
```

From a shell:

```
claude plugin install usage-bars --marketplace NabarunCode/claude-usage-bars
```

In the desktop app: click + next to the prompt box, then Plugins, Add marketplace with `NabarunCode/claude-usage-bars`, then Add plugin.

This repository is private: installing needs read access to it on GitHub and a git credential for github.com on the machine (an SSH key, or `gh auth login` then `gh auth setup-git`).
