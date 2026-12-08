# opencode-openui-tui

An OpenCode **TUI plugin** that renders constrained **OpenUI Lang** (` ```openui ` fenced blocks) as terminal UI.

This is intentionally scoped for terminal feasibility (read-only, small component set). The model is constrained by the prompt/spec generated from the library — it is only taught the allowed components.

## What it does

- Registers a TUI markdown code-block renderer for `openui`.
- Parses OpenUI Lang with `@openuidev/lang-core` using this repo's library schema.
- Renders supported components with OpenTUI/Solid elements.
- Shows an explicit error when output is invalid or outside the allowed library (no silent "best effort" support for unknown components).

## Screenshots

### Terminal (TUI)

![TUI screenshot 1](screenshots/tui/Screenshot%202026-12-08%20221617.png)
![TUI screenshot 2](screenshots/tui/Screenshot%202026-12-08%20221718.png)
![TUI screenshot 3](screenshots/tui/Screenshot%202026-12-08%20222151.png)
![TUI screenshot 4](screenshots/tui/Screenshot%202026-12-08%20222201.png)

### Desktop

![Desktop screenshot 1](screenshots/desktop/Screenshot%202026-12-08%20222313.png)
![Desktop screenshot 2](screenshots/desktop/Screenshot%202026-12-08%20222326.png)
![Desktop screenshot 3](screenshots/desktop/Screenshot%202026-12-08%20222338.png)
![Desktop screenshot 4](screenshots/desktop/Screenshot%202026-12-08%20222405.png)

## Allowed components (MVP)

`Root`, `Row`, `Card`, `Title`, `Text`, `Badge`, `KeyValue`, `Table`, `List`, `Divider`, `Callout`, `CodeBlock`, `BarChart`, `Image`, `Point`, `LineChart`, `AreaChart`, `PieChart`, `Progress`, `Metric`, `StackedBar`, `Sparkline`, `Steps`, `Tree`.

All renderers are theme-driven (use OpenCode `context.theme` tokens with fallbacks) so they follow the active OpenCode theme.

Not supported (by design): forms/inputs, buttons/actions/callbacks, arbitrary styling/links, Query/Mutation/state bindings, tool calls.

## Project layout

- `src/library.ts` — **source of truth** for allowed components + prompt rules.
- `src/generated/spec.json` — generated library spec (for tooling/reference).
- `src/generated/system-prompt.md` — generated constrained system prompt (use this for the agent).
- `src/tui.tsx` — OpenCode TUI plugin (`registerCodeBlockRenderer("openui", ...)`).
- `src/index.ts` — minimal server plugin entry.
- `scripts/generate-prompt.mjs` — regenerates spec + prompt.

## Install / use

1. Install deps:

```sh
npm install
```

2. (After changing `src/library.ts`) regenerate the prompt/spec:

```sh
npm run generate:prompt
```

3. Load the plugin in OpenCode (global config). Add this directory/package to `plugins` in `opencode.json` / `opencode.jsonc` (global `~/.config/opencode/opencode.json(c)`), per https://opencode.ai/docs/build/plugins. This loads the server part (so TUI can load the `./tui` part) and the `./gui-experimental` part for Desktop.

   ```json
   { "plugins": ["C:\\Users\\arjun\\opencode-openui-tui"] }
   ```

   (For a TUI-only remote-server fallback, `cli.json` can also be used, but `opencode.json` is the unified config.)

4. Constrain the model (important): create a dedicated OpenCode agent/mode that uses `src/generated/system-prompt.md` as its instructions (see OpenCode config/agent docs: https://opencode.ai/docs/config). This ensures the model only knows the allowed components. Do not rely on the renderer to "support everything".

## How the constraint works

- The system prompt is generated from `src/library.ts` (only these components exist in the spec).
- The prompt explicitly forbids unknown components/props, actions, state, tool calls, and requires a single ` ```openui ` block with `Root` as root.
- The renderer validates against the same schema and reports invalid/unknown output.

## Notes

- This targets the OpenCode **TUI** plugin surface. A Desktop (GUI) renderer would be a different `gui-experimental` part and could reuse the same library/spec.
- The code-block renderer hook renders `openui` fenced blocks; it does not replace OpenCode's whole message renderer.
- OpenUI reference: https://www.openui.com/docs and https://github.com/thesysdev/openui (see `examples/harnesses/pi` for the prompt/spec pattern used here).
