# WSL Environment Layout for Local MCP

When the host provides no system Node.js or Chrome (for example, WSL), `.opencode/opencode.jsonc` expects this user-space layout under `$HOME/.local`:

- Node.js LTS linked into `~/.local/bin`
- Chrome for Testing at `~/.local/chrome-for-testing/chrome-linux64/chrome`
- Libraries `libnss3`, `libnspr4`, and `libasound2t64` extracted under `~/.local/chromedeps`

The MCP configuration passes `--headless`, `--executablePath`, and `LD_LIBRARY_PATH` for this layout.