<p align="center">
  <img src="./assets/logo.svg" width="96" height="96" alt="Antigravity Codex Orchestrator Logo" />
</p>

<h1 align="center">Antigravity Codex Orchestrator (ChatGPT 力工)</h1>

<p align="center">
  <strong>Let Antigravity (Gemini 4) orchestrate your local ChatGPT (Codex CLI) as a dedicated coding worker</strong>
</p>

<p align="center">
  <a href="./README.md">简体中文</a> · <b>English</b>
</p>

<p align="center">
  <a href="https://github.com/LARIX-Studio/antigravity-codex-orchestrator/releases"><img src="https://img.shields.io/github/v/release/LARIX-Studio/antigravity-codex-orchestrator?color=2563eb&label=release" alt="Release" /></a>
  <a href="https://github.com/LARIX-Studio/antigravity-codex-orchestrator/stargazers"><img src="https://img.shields.io/github/stars/LARIX-Studio/antigravity-codex-orchestrator?color=f59e0b" alt="Stars" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-10b981.svg" alt="License" /></a>
  <img src="https://img.shields.io/badge/Antigravity-Plugin%20%2B%20MCP%20App%20%2B%20Sidecar-7c3aed.svg" alt="Antigravity Plugin" />
  <img src="https://img.shields.io/badge/Python-3.10%2B-3776ab.svg" alt="Python 3.10+" />
  <img src="https://img.shields.io/badge/Node.js-18%2B-339933.svg" alt="Node.js 18+" />
  <img src="https://img.shields.io/badge/OpenAI-Codex%20CLI-0f172a.svg" alt="Codex CLI" />
</p>

<p align="center">
  <em>Gemini leads architecture, research, atomic work-order compilation, and diff verification — while your local Codex CLI subscription executes heavy file edits and tests.<br/>Features a composer footer capsule, per-conversation isolated MCP App dual-pane panel, live subscription quota tracking, and a 7-tier starfield reasoning effort slider.</em>
</p>

---

## Visual Preview

### 1. Dual-Pane Control Center (Dark Theme)
Monitor **ChatGPT subscription quotas, generation throughput (`tok/s`), prompt cache hit rate, context usage, and the 7-tier starfield effort slider** on the left; inspect **live execution timelines, touched files, one-click Session ID copy, and safe stop controls** on the right.

<p align="center">
  <img src="./docs/screenshots/panel-dual-dark.png" alt="Dual-Pane Control Center Dark Preview" width="100%" />
</p>

### 2. Composer Footer Capsule & Adaptive Sidebar View

<table>
  <tr>
    <th width="62%">Composer Footer Capsule &amp; Floating Popover</th>
    <th width="38%">Auxiliary Sidebar (Light Adaptive Theme)</th>
  </tr>
  <tr>
    <td align="center" valign="top">
      <img src="./docs/screenshots/capsule-popover.png" alt="Composer Footer Capsule and Popover" width="100%" />
    </td>
    <td align="center" valign="top">
      <img src="./docs/screenshots/panel-sidebar-light.png" alt="Light Sidebar Mode" width="100%" />
    </td>
  </tr>
</table>

---

## Why This Plugin?

Developers using both **Antigravity (Gemini 4)** and a **ChatGPT subscription (Plus / Pro 100 / Pro 200 / Team)** often end up copy-pasting prompts and diffs manually across windows, or fighting defensive back-and-forth questions when delegating vague requirements to Codex CLI.

**Antigravity Codex Orchestrator** turns them into a clean **Orchestrator + Worker** pipeline:

| Role | Responsibility | Value |
| :--- | :--- | :--- |
| **Lead · Gemini 4** | Reads codebase, locks architectural contracts, compiles zero-ambiguity atomic work orders, reviews `git diff` & test output | Eliminates vague handoffs, scope creep, and defensive stalling |
| **Worker · Codex CLI** | Edits target files inside the chosen sandbox or isolated Git worktree, runs verification commands, returns structured JSON | Puts your local ChatGPT subscription quota to work on heavy implementation & refactors |

---

## Key Features

- **Composer Footer Capsule Sidecar**: Mounts a Shadow DOM pill directly into Antigravity's composer footer showing live toggle status, active elapsed time, and compact remaining quotas, with a floating glass popover on click.
- **Strict Per-Conversation Isolation (`settings.json` v2)**: Each conversation maintains its own enable toggle, model, effort level, service tier, sandbox mode, worktree switch, task history, and telemetry. Turning it off injects an explicit `PreInvocation` cancellation notice to invalidate earlier active instructions.
- **7-Tier Starfield Reasoning Effort Slider**: Supports `low`, `medium`, `high`, `xhigh`, `max`, `ultra`, and `persistent` tiers (plus dynamic future tiers from `models_cache.json`). Right-click the slider to customize animation speed, tick marks, and theme (`starfield` / `dot-matrix`).
- **Dynamic Plan & Quota Awareness**: Reads local Codex rollout logs to adapt automatically to Plus dual windows (5h + weekly), Pro 100 / Pro 200, Team / Enterprise, or unlimited credits — warning before exhaustion and handing control cleanly back to Gemini on rate limits.
- **Native Service Tier Passthrough**: Switch between `default`, `fast` (low-latency), and `flex` (quota-saving) queues via `--service-tier`.
- **Anti-Defensive Work Orders & Seamless `resume`**: Uses structured JSON Schema reporting, effort-scaled hard & idle-stall watchdogs (up to 60 minutes for `persistent`), and preserves `session_id`, `files_touched`, and `git_snapshot` on timeout or manual stop so work can be resumed without starting over.
- **Git Worktree Concurrency**: Toggle `--worktree` to execute parallel sub-tasks in isolated branch directories without workspace conflicts.
- **Silent by Default**: Zero prompt overhead and zero unnecessary tool calls in conversations where the worker toggle is off.

---

## Architecture

```mermaid
flowchart LR
    U["User Request"] --> AGY["Antigravity (Gemini 4 Lead)"]
    CAP["Composer Capsule Sidecar\n(sidecars/codex_capsule)"] <--> STATE[("Per-Conversation State\nsettings.json / runs/")]
    PANEL["MCP App Control Panel\n(server/codex_mcp_app.py)"] <--> STATE
    STATE --> HOOK["PreInvocation Hook\n(hooks/inject_codex_state.py)"]
    HOOK -->|"Injects config when enabled\nRevokes state when disabled"| AGY
    AGY -->|"Compiles atomic work order"| DISPATCH["codex_worker.py\nToggle Gate + Watchdog"]
    DISPATCH -->|"codex exec --json"| CLI["Local OpenAI Codex CLI\n(ChatGPT Subscription)"]
    CLI -->|"Live events + rollout telemetry"| STATE
    CLI -->|"Structured JSON + git_snapshot"| AGY
    AGY -->|"Reviews Diff & Tests"| DONE["Final Delivery"]
```

---

## Prerequisites

1. **Antigravity Desktop or IDE** (with native Plugins, Hooks, MCP App, and Sidecar support).
2. **OpenAI Codex CLI** authenticated with your ChatGPT account:
   ```bash
   codex login
   codex login status
   ```
   > On Windows, Store-installed Codex packages and VS Code ChatGPT extension binaries are auto-discovered. You can also set `CODEX_BIN` explicitly.
3. **Python 3.10+** with the `mcp` package (`pip install -r requirements.txt`).
4. **Node.js 18+** (required for the composer footer capsule sidecar).

---

## Installation

### Option 1: One-Line Installer (Recommended)

**Windows (PowerShell):**
```powershell
irm https://raw.githubusercontent.com/LARIX-Studio/antigravity-codex-orchestrator/main/scripts/install.ps1 | iex
```

**macOS / Linux:**
```bash
curl -fsSL https://raw.githubusercontent.com/LARIX-Studio/antigravity-codex-orchestrator/main/scripts/install.sh | bash
```

### Option 2: Clone & Run Local Installer

```bash
git clone https://github.com/LARIX-Studio/antigravity-codex-orchestrator.git
cd antigravity-codex-orchestrator
```

- **Windows**: `powershell -ExecutionPolicy Bypass -File .\scripts\install.ps1`
- **macOS / Linux**: `bash ./scripts/install.sh`

### Option 3: Manual Installation

Copy the plugin files into:
- Windows: `%USERPROFILE%\.gemini\config\plugins\codex-orchestrator`
- macOS / Linux: `~/.gemini/config/plugins/codex-orchestrator`

Install the Python dependency:
```bash
pip install -r requirements.txt
```

Restart or reload Antigravity, enable **Codex 力工调度** in Plugins Manager, and click the composer footer capsule (or ask `"打开 ChatGPT 力工控制面板"`).

---

## Development & UI Build

After editing files under `ui-src/`, rebuild the single-file inline bundle `server/ui/panel.html`:

```bash
cd ui-src
npm install
npm run build
```

See [CONTRIBUTING.md](./CONTRIBUTING.md) for validation checks and PR guidelines.

---

## Uninstall

- **Windows**: `powershell -ExecutionPolicy Bypass -File .\scripts\uninstall.ps1` (add `-PurgeData` to also remove saved settings and run logs)
- **macOS / Linux**: `bash ./scripts/uninstall.sh` (add `--purge-data` to also remove saved data)

---

## Disclaimer

- This is an independent community-maintained third-party plugin and is **not** affiliated with, endorsed by, or sponsored by **Google / Antigravity** or **OpenAI / ChatGPT**.
- Everything runs 100% locally. Settings and run logs stay strictly under `~/.gemini/antigravity/plugin_data/codex-orchestrator/` with zero third-party telemetry.

---

## Credits & License

- Effort slider UI & physics motion engine (`effort_upstream.mjs`) adapted from **[LLYSH-HANNARI/antigravity-Codex-Claude-effort-slider](https://github.com/LLYSH-HANNARI/antigravity-Codex-Claude-effort-slider)** (Copyright (c) 2026 月上寒, MIT License). See [THIRD-PARTY-NOTICES.md](./THIRD-PARTY-NOTICES.md) for full notices.
- Released under the **[MIT License](./LICENSE)**.
