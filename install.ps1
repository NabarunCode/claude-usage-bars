# Installs (or updates) the usage-bars plugin for Claude Code on Windows.
# Run it again at any time to update to the latest version.
#   irm https://raw.githubusercontent.com/NabarunCode/claude-usage-bars/main/install.ps1 | iex
# or, from a copy of the repository: double-click install.cmd.
# Either way the plugin itself is downloaded from GitHub.

# A script block keeps these names out of your PowerShell session.
& {
    $Repo   = "NabarunCode/claude-usage-bars"
    $Market = "claude-usage-bars"
    $Plugin = "usage-bars@claude-usage-bars"

    function Step($m) { Write-Host ""; Write-Host "==> $m" -ForegroundColor Cyan }
    function Ok($m)   { Write-Host "    OK: $m" -ForegroundColor Green }
    function Fail($m) { Write-Host "    $m" -ForegroundColor Red; throw "usage-bars install stopped." }
    function Have($c) { [bool](Get-Command $c -ErrorAction SilentlyContinue) }

    Step "Step 1 of 5: Claude Code command-line tool"
    if (-not (Have claude)) {
        Write-Host "    'claude' was not found. Installing it..."
        try { $installer = Invoke-RestMethod https://claude.ai/install.ps1 -ErrorAction Stop }
        catch { Fail "Downloading the Claude Code installer failed: $_" }
        Invoke-Expression $installer
        $env:Path = "$env:USERPROFILE\.local\bin;$env:Path"
        if (-not (Have claude)) { Fail "Claude Code installed, but 'claude' is not on your PATH yet. Open a new PowerShell window and run this script again." }
    }
    Ok (claude --version)

    Step "Step 2 of 5: git"
    if (-not (Have git)) { Fail "git is not installed. Install it from https://git-scm.com/download/win (or: winget install Git.Git), then run this script again." }
    Ok (git --version)

    Step "Step 3 of 5: Add the plugin marketplace"
    claude plugin marketplace add $Repo
    if ($LASTEXITCODE -ne 0) { Fail "Adding the marketplace failed." }
    claude plugin marketplace update $Market *> $null

    Step "Step 4 of 5: Install the plugin for every session on this computer"
    claude plugin install $Plugin --scope user
    if ($LASTEXITCODE -ne 0) { Fail "Installing the plugin failed." }
    claude plugin update $Plugin --scope user

    Step "Step 5 of 5: Check"
    $entry = $null
    try { $entry = (claude plugin list --json 2>$null | Out-String | ConvertFrom-Json) | Where-Object { $_.id -eq $Plugin -and $_.scope -eq "user" } | Select-Object -First 1 } catch { }
    if ($entry) {
        Ok "usage-bars $($entry.version) is installed. Close and reopen Claude Code (or start a new session) to see the card."
    } else {
        Fail "usage-bars did not show up in 'claude plugin list'. Run it to see what is installed."
    }
}
