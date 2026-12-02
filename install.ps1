# Installs (or updates) the usage-bars plugin for Claude Code on Windows.
# Run it again at any time to update to the latest version.
#   powershell -ExecutionPolicy Bypass -File install.ps1
# or double-click install.cmd.

$Repo   = "NabarunCode/claude-usage-bars"
$Market = "claude-usage-bars"
$Plugin = "usage-bars@claude-usage-bars"

function Step($m) { Write-Host ""; Write-Host "==> $m" -ForegroundColor Cyan }
function Ok($m)   { Write-Host "    OK: $m" -ForegroundColor Green }
function Fail($m) { Write-Host "    $m" -ForegroundColor Red; exit 1 }
function Have($c) { [bool](Get-Command $c -ErrorAction SilentlyContinue) }
function CanReadRepo {
    $env:GIT_TERMINAL_PROMPT = "0"
    git ls-remote "https://github.com/$Repo.git" *> $null
    if ($LASTEXITCODE -eq 0) { return $true }
    git ls-remote "git@github.com:$Repo.git" *> $null
    return ($LASTEXITCODE -eq 0)
}

Step "Step 1 of 5: Claude Code command-line tool"
if (-not (Have claude)) {
    Write-Host "    'claude' was not found. Installing it..."
    Invoke-RestMethod https://claude.ai/install.ps1 | Invoke-Expression
    $env:Path = "$env:USERPROFILE\.local\bin;$env:Path"
    if (-not (Have claude)) { Fail "Claude Code installed, but 'claude' is not on your PATH yet. Open a new PowerShell window and run this script again." }
}
Ok (claude --version)

Step "Step 2 of 5: GitHub access to $Repo (private repository)"
if (-not (Have git)) { Fail "git is not installed. Install it from https://git-scm.com/download/win (or: winget install Git.Git), then run this script again." }
if (CanReadRepo) {
    Ok "git can read the repository"
} else {
    if (-not (Have gh)) {
        if (Have winget) {
            Write-Host "    git can't read the repository yet. Installing the GitHub CLI to sign in..."
            winget install --id GitHub.cli -e --accept-source-agreements --accept-package-agreements
            $env:Path = "$env:ProgramFiles\GitHub CLI;$env:Path"
        }
        if (-not (Have gh)) { Fail "Install the GitHub CLI (https://cli.github.com), run 'gh auth login' and 'gh auth setup-git', then run this script again." }
    }
    gh auth status *> $null
    if ($LASTEXITCODE -ne 0) {
        gh auth login --hostname github.com --git-protocol https --web
        if ($LASTEXITCODE -ne 0) { Fail "GitHub sign-in did not finish." }
    }
    gh auth setup-git
    if (-not (CanReadRepo)) { Fail "Still can't read $Repo. Check that your GitHub account has access to it." }
    Ok "git can read the repository"
}

Step "Step 3 of 5: Add the plugin marketplace"
claude plugin marketplace add $Repo
if ($LASTEXITCODE -ne 0) { Fail "Adding the marketplace failed." }
claude plugin marketplace update $Market *> $null

Step "Step 4 of 5: Install the plugin for your user (every session)"
claude plugin install $Plugin --scope user
if ($LASTEXITCODE -ne 0) { Fail "Installing the plugin failed." }
claude plugin update $Plugin *> $null

Step "Step 5 of 5: Check"
$list = (claude plugin list 2>$null) -join "`n"
$entry = [regex]::Match($list, "(?m)^\s*>\s*" + [regex]::Escape($Plugin) + "(\r?\n\s+\S.*){1,3}").Value
if ($entry -match "Scope: user") {
    Write-Host $entry
    Ok "usage-bars is installed. Start a new Claude Code session to see the bar (or run /reload-plugins in an open one)."
} else {
    Fail "usage-bars did not show up in 'claude plugin list'. Run it to see what is installed."
}
