import { generateSystemPrompt } from "@openuidev/lang-core";
import { Plugin } from "@opencode/plugin";
import { library, promptOptions } from "./library";

const AGENT_ID = "openui";

const AGENT_PREAMBLE = `You are running inside OpenCode (a coding agent harness) as a read-only, plan/summary-style agent.

Your job is to understand the user's request (using available read/search/web tools when needed) and respond with a structured visual answer rendered in the terminal.

Behavior (similar to OpenCode's Plan mode intent):
- Read-only: do not edit project files. You may explore code, read files, search, and use web tools to gather facts.
- Shell commands require permission and should be avoided unless necessary for read-only inspection.
- Focus on clear analysis, plans, checklists, status, comparisons, and summaries.
- When the user asks for implementation, give a concrete plan/structure (not code edits) unless they switch agents.

Output contract (strict):
- Your FINAL assistant response must be a single \`\`\`openui fenced code block containing valid OpenUI Lang.
- No prose/markdown before or after the block.
- Use ONLY the components and rules defined below.`;

/**
 * Server-side part.
 *
 * Registers the read-only `openui` agent (same system prompt as the
 * file-based agent in ~/.config/opencode/agents/openui.md) whenever this
 * plugin is loaded from opencode.json — e.g. after `opencode plugin add`.
 * Rendering itself lives in ./tui (TUI) and ./gui-experimental (Desktop).
 *
 * If a user-defined `openui` agent already exists (config/file), it is
 * left untouched. Disable registration with plugin option { agent: false }.
 */
export default Plugin.define({
  id: "openui.tui",
  async setup(ctx) {
    if ((ctx.options as { agent?: unknown } | undefined)?.agent === false) return;

    const generated = generateSystemPrompt({
      library: library.toSpec(),
      promptOptions,
    });
    const system = `${AGENT_PREAMBLE}\n\n${generated}`;

    await ctx.agent.transform((editor) => {
      if (editor.get(AGENT_ID)) return;
      editor.update(AGENT_ID, (agent) => {
        agent.description =
          "Produces read-only structured visual answers as OpenUI Lang (terminal UI) — like a plan/summary mode with rich display";
        agent.mode = "primary";
        agent.color = "#6E9BCF";
        agent.system = system;
        agent.permissions = [
          ...agent.permissions,
          { action: "edit", resource: "*", effect: "deny" },
          { action: "shell", resource: "*", effect: "ask" },
        ];
      });
    });
  },
});
