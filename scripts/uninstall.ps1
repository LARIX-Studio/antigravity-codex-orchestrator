<#
.SYNOPSIS
    Uninstall Antigravity Codex Orchestrator plugin on Windows.
.PARAMETER PurgeData
    Also delete saved conversation settings and run history under plugin_data.
#>

[CmdletBinding()]
param(
    [string]$TargetDir = (Join-Path $HOME '.gemini\config\plugins\codex-orchestrator'),
    [switch]$PurgeData
)

$ErrorActionPreference = 'Stop'

if (Test-Path $TargetDir) {
    Remove-Item -Recurse -Force $TargetDir
    Write-Host "[codex-orchestrator] Removed plugin directory: $TargetDir" -ForegroundColor Green
} else {
    Write-Host "[codex-orchestrator] Plugin directory not found: $TargetDir" -ForegroundColor Yellow
}

$dataDir = Join-Path $HOME '.gemini\antigravity\plugin_data\codex-orchestrator'
if ($PurgeData) {
    if (Test-Path $dataDir) {
        Remove-Item -Recurse -Force $dataDir
        Write-Host "[codex-orchestrator] Purged plugin data: $dataDir" -ForegroundColor Green
    }
} elseif (Test-Path $dataDir) {
    Write-Host "[codex-orchestrator] User settings & run history preserved at: $dataDir (pass -PurgeData to remove)" -ForegroundColor Cyan
}

Write-Host '[codex-orchestrator] Uninstall complete. Restart Antigravity to take effect.' -ForegroundColor Green
