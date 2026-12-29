<#
.SYNOPSIS
    Install or update Antigravity Codex Orchestrator plugin on Windows.
.DESCRIPTION
    Supports both local repository installation and one-line remote installation:
      irm https://raw.githubusercontent.com/LARIX-Studio/antigravity-codex-orchestrator/main/scripts/install.ps1 | iex
    Set $env:CODEX_ORCH_MIRROR="https://gh-proxy.com/" to accelerate GitHub downloads if needed.
#>

[CmdletBinding()]
param(
    [string]$TargetDir = (Join-Path $HOME '.gemini\config\plugins\codex-orchestrator'),
    [string]$Repo = 'LARIX-Studio/antigravity-codex-orchestrator',
    [string]$Ref = 'main',
    [switch]$SkipPip
)

$ErrorActionPreference = 'Stop'

function Write-Info($msg) { Write-Host "[codex-orchestrator] $msg" -ForegroundColor Cyan }
function Write-Ok($msg)   { Write-Host "[codex-orchestrator] $msg" -ForegroundColor Green }
function Write-Warn($msg) { Write-Host "[codex-orchestrator] $msg" -ForegroundColor Yellow }

$pluginItems = @(
    'plugin.json',
    'hooks.json',
    'mcp_config.json',
    'THIRD-PARTY-NOTICES.md',
    'requirements.txt',
    'assets',
    'hooks',
    'rules',
    'server',
    'sidecars',
    'skills',
    'ui-src'
)

$tempRoot = $null
$sourceRoot = $null

try {
    # 1. Determine local checkout vs remote zip download
    $scriptPath = $PSCommandPath
    if ($scriptPath) {
        $candidate = Split-Path -Parent (Split-Path -Parent $scriptPath)
        if (Test-Path (Join-Path $candidate 'plugin.json')) {
            $sourceRoot = $candidate
            Write-Info "Installing from local repository: $sourceRoot"
        }
    }

    if (-not $sourceRoot) {
        $mirror = ''
        if ($env:CODEX_ORCH_MIRROR) {
            $mirror = $env:CODEX_ORCH_MIRROR.Trim().TrimEnd('/') + '/'
        }
        $zipUrl = "${mirror}https://github.com/$Repo/archive/refs/heads/$Ref.zip"
        $tempRoot = Join-Path ([System.IO.Path]::GetTempPath()) ("codex-orch-" + [guid]::NewGuid().ToString('N').Substring(0, 8))
        New-Item -ItemType Directory -Path $tempRoot -Force | Out-Null
        $zipFile = Join-Path $tempRoot 'repo.zip'

        Write-Info "Downloading plugin archive from: $zipUrl"
        Invoke-WebRequest -Uri $zipUrl -OutFile $zipFile -UseBasicParsing
        Expand-Archive -Path $zipFile -DestinationPath $tempRoot -Force

        $extracted = Get-ChildItem -Path $tempRoot -Directory | Where-Object {
            Test-Path (Join-Path $_.FullName 'plugin.json')
        } | Select-Object -First 1

        if (-not $extracted) {
            throw 'Downloaded archive does not contain plugin.json.'
        }
        $sourceRoot = $extracted.FullName
    }

    # 2. Deploy plugin files (preserving user runtime plugin_data)
    Write-Info "Deploying plugin files to: $TargetDir"
    if (-not (Test-Path $TargetDir)) {
        New-Item -ItemType Directory -Path $TargetDir -Force | Out-Null
    }

    foreach ($item in $pluginItems) {
        $srcPath = Join-Path $sourceRoot $item
        if (-not (Test-Path $srcPath)) { continue }
        $dstPath = Join-Path $TargetDir $item

        if (Test-Path $srcPath -PathType Container) {
            if (Test-Path $dstPath) { Remove-Item -Recurse -Force $dstPath }
            New-Item -ItemType Directory -Path $dstPath -Force | Out-Null
            Get-ChildItem -Path $srcPath -Recurse -File | Where-Object {
                $_.FullName -notmatch '\\(node_modules|__pycache__|\.state)\\' -and $_.Extension -ne '.pyc'
            } | ForEach-Object {
                $rel = $_.FullName.Substring($srcPath.Length + 1)
                $outFile = Join-Path $dstPath $rel
                $outDir = Split-Path -Parent $outFile
                if (-not (Test-Path $outDir)) { New-Item -ItemType Directory -Path $outDir -Force | Out-Null }
                Copy-Item -Path $_.FullName -Destination $outFile -Force
            }
        } else {
            Copy-Item -Path $srcPath -Destination $dstPath -Force
        }
    }
    Write-Ok 'Plugin files installed successfully.'

    # 3. Check Python & MCP dependency
    $pyCmd = Get-Command python -ErrorAction SilentlyContinue
    if (-not $pyCmd) {
        Write-Warn 'Python 3.10+ not found on PATH. Please install Python 3.10+ and run: pip install mcp'
    } else {
        $hasMcp = $false
        try {
            & python -c "import mcp; from mcp.server.mcpserver import MCPServer" 2>$null
            if ($LASTEXITCODE -eq 0) { $hasMcp = $true }
        } catch {}

        if ($hasMcp) {
            Write-Ok 'Python MCP runtime verified.'
        } elseif (-not $SkipPip) {
            Write-Info 'Installing required Python package: mcp ...'
            & python -m pip install -q "mcp>=1.9.0"
            if ($LASTEXITCODE -eq 0) {
                Write-Ok 'Installed Python package: mcp.'
            } else {
                Write-Warn 'Auto pip install failed. Please run manually: python -m pip install "mcp>=1.9.0"'
            }
        } else {
            Write-Warn 'Skipped pip install (-SkipPip). Ensure Python package "mcp" is installed.'
        }
    }

    # 4. Check Node.js (for composer capsule sidecar)
    $nodeCmd = Get-Command node -ErrorAction SilentlyContinue
    if ($nodeCmd) {
        $nodeVer = (& node -v 2>$null).Trim()
        Write-Ok "Node.js detected ($nodeVer) - composer footer capsule sidecar ready."
    } else {
        Write-Warn 'Node.js 18+ not found on PATH. The bottom composer capsule sidecar requires Node.js 18+.'
    }

    # 5. Check Codex CLI
    $codexCmd = Get-Command codex -ErrorAction SilentlyContinue
    if ($codexCmd) {
        Write-Ok "Codex CLI found on PATH: $($codexCmd.Source)"
    } else {
        Write-Info 'Codex CLI not on PATH (Windows Store Codex App / VS Code extension will be auto-detected at runtime).'
    }

    Write-Host ''
    Write-Ok 'Installation complete! Next steps:'
    Write-Host '  1. Restart or reload Antigravity Desktop / IDE.'
    Write-Host '  2. Enable "Codex 力工调度" in Plugins Manager if not automatically enabled.'
    Write-Host '  3. Click the bottom composer capsule or ask: "打开 ChatGPT 力工控制面板".'
} finally {
    if ($tempRoot -and (Test-Path $tempRoot)) {
        Remove-Item -Recurse -Force $tempRoot -ErrorAction SilentlyContinue
    }
}
