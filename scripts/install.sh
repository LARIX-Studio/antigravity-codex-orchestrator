#!/usr/bin/env bash
# Install or update Antigravity Codex Orchestrator plugin on macOS / Linux.
# One-line install:
#   curl -fsSL https://raw.githubusercontent.com/LARIX-Studio/antigravity-codex-orchestrator/main/scripts/install.sh | bash
# Optional mirror acceleration:
#   CODEX_ORCH_MIRROR="https://gh-proxy.com/" curl -fsSL ... | bash

set -euo pipefail

REPO="${CODEX_ORCH_REPO:-LARIX-Studio/antigravity-codex-orchestrator}"
REF="${CODEX_ORCH_REF:-main}"
TARGET_DIR="${CODEX_ORCH_TARGET:-$HOME/.gemini/config/plugins/codex-orchestrator}"
SKIP_PIP="${CODEX_ORCH_SKIP_PIP:-0}"

info() { printf '\033[36m[codex-orchestrator]\033[0m %s\n' "$1"; }
ok()   { printf '\033[32m[codex-orchestrator]\033[0m %s\n' "$1"; }
warn() { printf '\033[33m[codex-orchestrator]\033[0m %s\n' "$1"; }

TEMP_DIR=""
cleanup() {
  if [[ -n "$TEMP_DIR" && -d "$TEMP_DIR" ]]; then
    rm -rf "$TEMP_DIR"
  fi
}
trap cleanup EXIT

SOURCE_ROOT=""
if [[ -n "${BASH_SOURCE[0]:-}" && -f "${BASH_SOURCE[0]}" ]]; then
  SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
  CANDIDATE="$(cd "$SCRIPT_DIR/.." && pwd)"
  if [[ -f "$CANDIDATE/plugin.json" ]]; then
    SOURCE_ROOT="$CANDIDATE"
    info "Installing from local repository: $SOURCE_ROOT"
  fi
fi

if [[ -z "$SOURCE_ROOT" ]]; then
  MIRROR=""
  if [[ -n "${CODEX_ORCH_MIRROR:-}" ]]; then
    MIRROR="${CODEX_ORCH_MIRROR%/}/"
  fi
  TAR_URL="${MIRROR}https://github.com/${REPO}/archive/refs/heads/${REF}.tar.gz"
  TEMP_DIR="$(mktemp -d)"
  info "Downloading plugin archive from: $TAR_URL"
  curl -fsSL "$TAR_URL" | tar -xz -C "$TEMP_DIR"
  SOURCE_ROOT="$(find "$TEMP_DIR" -maxdepth 2 -name 'plugin.json' -exec dirname {} \; | head -n 1)"
  if [[ -z "$SOURCE_ROOT" || ! -f "$SOURCE_ROOT/plugin.json" ]]; then
    echo "Error: Downloaded archive does not contain plugin.json." >&2
    exit 1
  fi
fi

info "Deploying plugin files to: $TARGET_DIR"
mkdir -p "$TARGET_DIR"

ITEMS=(
  plugin.json
  hooks.json
  mcp_config.json
  THIRD-PARTY-NOTICES.md
  requirements.txt
  assets
  hooks
  rules
  server
  sidecars
  skills
  ui-src
)

for item in "${ITEMS[@]}"; do
  src="$SOURCE_ROOT/$item"
  [[ -e "$src" ]] || continue
  dst="$TARGET_DIR/$item"
  if [[ -d "$src" ]]; then
    rm -rf "$dst"
    mkdir -p "$dst"
    (cd "$src" && tar --exclude='node_modules' --exclude='__pycache__' --exclude='*.pyc' --exclude='.state' -cf - .) | (cd "$dst" && tar -xf -)
  else
    cp -f "$src" "$dst"
  fi
done

chmod +x "$TARGET_DIR/hooks/inject_codex_state.py" \
         "$TARGET_DIR/server/codex_mcp_app.py" \
         "$TARGET_DIR/skills/codex-worker/scripts/codex_worker.py" 2>/dev/null || true

ok "Plugin files installed successfully."

# Check Python & MCP package
PYTHON_BIN="$(command -v python3 || command -v python || true)"
if [[ -z "$PYTHON_BIN" ]]; then
  warn "Python 3.10+ not found. Please install Python 3.10+ and run: pip install 'mcp>=1.9.0'"
else
  if "$PYTHON_BIN" -c "import mcp; from mcp.server.mcpserver import MCPServer" >/dev/null 2>&1; then
    ok "Python MCP runtime verified ($PYTHON_BIN)."
  elif [[ "$SKIP_PIP" != "1" ]]; then
    info "Installing required Python package: mcp ..."
    if "$PYTHON_BIN" -m pip install -q "mcp>=1.9.0"; then
      ok "Installed Python package: mcp."
    else
      warn "Auto pip install failed. Please run manually: $PYTHON_BIN -m pip install 'mcp>=1.9.0'"
    fi
  else
    warn "Skipped pip install. Ensure Python package 'mcp>=1.9.0' is installed."
  fi
fi

# Check Node.js
if command -v node >/dev/null 2>&1; then
  ok "Node.js detected ($(node -v)) - composer footer capsule sidecar ready."
else
  warn "Node.js 18+ not found. The bottom composer capsule sidecar requires Node.js 18+."
fi

# Check Codex CLI
if command -v codex >/dev/null 2>&1; then
  ok "Codex CLI detected: $(command -v codex)"
else
  warn "Codex CLI not found on PATH. Install OpenAI Codex CLI and sign in via 'codex login'."
fi

printf '\n'
ok "Installation complete! Next steps:"
echo "  1. Restart or reload Antigravity Desktop / IDE."
echo "  2. Enable 'Codex 力工调度' in Plugins Manager if needed."
echo "  3. Click the bottom composer capsule or ask: '打开 ChatGPT 力工控制面板'."
