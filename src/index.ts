import { Plugin } from "@opencode/plugin";

/**
 * Server-side part (minimal).
 * The TUI renderer lives in ./tui (src/tui.tsx). This part exists so the
 * package also works as a standard OpenCode plugin package.
 */
export default Plugin.define({
  id: "openui.tui",
  async setup() {
    // No server hooks needed. Rendering is handled by the TUI part.
  },
});
