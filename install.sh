#!/usr/bin/env bash
# Register the gptimage MCP server and skill with Claude Code.
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SKILL_SRC="$DIR/skill/gptimage"
SKILL_DST="$HOME/.claude/skills/gptimage"

# Pixel-art welcome — the first thing you see when you run it.
[ -f "$DIR/src/banner.txt" ] && cat "$DIR/src/banner.txt"

echo "==> Installing npm dependencies"
( cd "$DIR" && npm install --silent )

echo "==> Registering MCP server 'gptimage' (user scope)"
# Remove any prior registration so re-running is idempotent.
claude mcp remove gptimage -s user >/dev/null 2>&1 || true
claude mcp add gptimage -s user -- node "$DIR/src/server.js"

echo "==> Installing the /gptimage skill"
mkdir -p "$HOME/.claude/skills"
if [ -d "$SKILL_SRC" ]; then
  cp -R "$SKILL_SRC" "$SKILL_DST"
fi

echo
printf '%s\n' "==> Tool registered (MCP 'gptimage' + /gptimage skill)."
printf '%s\n' "    Authentication is read from \${CODEX_HOME:-\$HOME/.codex}/auth.json."
printf '%s\n' "    Codex owns login and token refresh; GPTImage never writes credentials."
