import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { generateSystemPrompt } from "@openuidev/lang-core";
import { library, promptOptions } from "../src/library.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "src", "generated");
mkdirSync(outDir, { recursive: true });

const spec = library.toSpec();
const specWithOptions = { ...spec, promptOptions };

const prompt = generateSystemPrompt({
  library: spec,
  promptOptions,
});

writeFileSync(join(outDir, "spec.json"), JSON.stringify(specWithOptions, null, 2) + "\n");
writeFileSync(join(outDir, "system-prompt.md"), prompt + "\n");

console.log("Wrote src/generated/spec.json and src/generated/system-prompt.md");
console.log(`Prompt length: ${prompt.length} chars`);
