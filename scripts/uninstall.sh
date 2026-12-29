#!/usr/bin/env bash
# Uninstall Antigravity Codex Orchestrator plugin on macOS / Linux.
# Pass --purge-data to also delete saved conversation settings and run logs.

set -euo pipefail

TARGET_DIR="${CODEX_ORCH_TARGET:-$HOME/.gemini/config/plugins/codex-orchestrator}"
DATA_DIR="$HOME/.gemini/antigravity/plugin_data/codex-orchestrator"
PURGE=0

for arg in "$@"; do
  if [[ "$arg" == "--purge-data" ]]; then
    PURGE=1
  fi
done

if [[ -d "$TARGET_DIR" ]]; then
  rm -rf "$TARGET_DIR"
  echo "[codex-orchestrator] Removed plugin directory: $TARGET_DIR"
else
  echo "[codex-orchestrator] Plugin directory not found: $TARGET_DIR"
fi

if [[ "$PURGE" == "1" ]]; then
  if [[ -d "$DATA_DIR" ]]; then
    rm -rf "$DATA_DIR"
    echo "[codex-orchestrator] Purged plugin data: $DATA_DIR"
  fi
elif [[ -d "$DATA_DIR" ]]; then
  echo "[codex-orchestrator] User settings & run history preserved at: $DATA_DIR (pass --purge-data to remove)"
fi

echo "[codex-orchestrator] Uninstall complete. Restart Antigravity to take effect."
