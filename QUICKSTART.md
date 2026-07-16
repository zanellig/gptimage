# GPTImage — Quickstart

Make Claude Code generate images with your ChatGPT subscription. Powered by GPT Image 2. No API key.

## 1. Authenticate Codex

GPTImage reads Codex credentials but never refreshes or writes them. Log in with the same absolute `CODEX_HOME` that the MCP server will use:

```bash
CODEX_HOME="$HOME/.codex" codex login
```

## 2. Install

```bash
git clone https://github.com/Connected-Mate/gptimage.git
cd gptimage
npm install
./install.sh
```

`./install.sh` registers the image tool with Claude Code globally. Configure its MCP environment with the same `CODEX_HOME` when using a non-default Codex home.

## 3. Use it — in any project

Restart Claude Code, open any project, and ask:

```
Generate a watercolor red fox in snow and save it to fox.png using the gptimage tool.
```

## Handy command

```bash
npm run gen -- -p "a neon city at night" -o city.png --size 1536x1024
```

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `Not authenticated` or `unauthorized (401)` | Run `codex login` with the MCP server's `CODEX_HOME`, then retry |
| Claude Code doesn't see the tool | Restart Claude Code; check `claude mcp list` shows `gptimage` connected |
| `429 rate limited` | Your ChatGPT plan hit its limit — wait and retry |
