#!/usr/bin/env bash
# Installs (or updates) the usage-bars plugin for Claude Code on macOS and Linux.
# Run it again at any time to update to the latest version.
#   curl -fsSL https://raw.githubusercontent.com/NabarunCode/claude-usage-bars/main/install.sh | bash
# or, from a copy of the repository: bash install.sh
# Either way the plugin itself is downloaded from GitHub.
set -u

REPO="NabarunCode/claude-usage-bars"
MARKET="claude-usage-bars"
PLUGIN="usage-bars@claude-usage-bars"

step() { printf '\n\033[1;36m==> %s\033[0m\n' "$1"; }
ok()   { printf '\033[32m    OK: %s\033[0m\n' "$1"; }
fail() { printf '\033[31m    %s\033[0m\n' "$1"; exit 1; }

# The plugin's entry in `claude plugin list --json`, if it is installed for this user.
installed_version() {
  claude plugin list --json 2>/dev/null | awk -v id="\"$PLUGIN\"" '
    index($0, "\"id\": " id) { f = 1 }
    f && /"version":/ { gsub(/[",]/, ""); v = $2 }
    f && /"scope": "user"/ { s = 1 }
    f && /}/ { exit }
    END { if (s) print v; else exit 1 }'
}

# Everything runs inside main, so a download cut off halfway through runs nothing.
main() {
set -o pipefail

step "Step 1 of 5: Claude Code command-line tool"
if ! command -v claude >/dev/null 2>&1; then
  echo "    'claude' was not found. Installing it..."
  installer="$(curl -fsSL https://claude.ai/install.sh)" || fail "Downloading the Claude Code installer failed. Check your internet connection, or see https://code.claude.com/docs/en/setup"
  bash -c "$installer" || fail "The Claude Code installer failed. See https://code.claude.com/docs/en/setup"
  export PATH="$HOME/.local/bin:$PATH"
  command -v claude >/dev/null 2>&1 || fail "Claude Code installed, but 'claude' is not on your PATH yet. Open a new terminal and run this script again."
fi
ok "$(claude --version)"

step "Step 2 of 5: git"
command -v git >/dev/null 2>&1 || fail "git is not installed. Install it (https://git-scm.com/downloads, or your package manager), then run this script again."
ok "$(git --version)"

step "Step 3 of 5: Add the plugin marketplace"
claude plugin marketplace add "$REPO" || fail "Adding the marketplace failed."
claude plugin marketplace update "$MARKET" >/dev/null 2>&1 || true

step "Step 4 of 5: Install the plugin for every session on this computer"
claude plugin install "$PLUGIN" --scope user || fail "Installing the plugin failed."
claude plugin update "$PLUGIN" --scope user || true

step "Step 5 of 5: Check"
if version="$(installed_version)"; then
  ok "usage-bars $version is installed. Close and reopen Claude Code (or start a new session) to see the card."
else
  fail "usage-bars did not show up in 'claude plugin list'. Run it to see what is installed."
fi
}

main "$@"
