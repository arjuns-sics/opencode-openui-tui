import { createLibrary, defineComponent, type PromptOptions } from "@openuidev/lang-core";
import { z } from "zod/v4";

/**
 * Terminal-safe OpenUI component library for OpenCode TUI.
 *
 * This is the ONLY set of components the model is allowed to use.
 * The system prompt/spec is generated from this library, so unsupported
 * components are never taught to the model.
 */

// ─── Components (renderers are terminal-side; kept as no-op markers here) ───

const Root = defineComponent({
  name: "Root",
  description:
    "Top-level vertical container. Every response must use Root as the root element.",
  props: z.object({
    children: z.array(z.any()).describe("Child elements in display order."),
  }),
  component: "Root",
});

const Row = defineComponent({
  name: "Row",
  description: "Horizontal layout for a small number of children (use sparingly in terminals).",
  props: z.object({
    children: z.array(z.any()).describe("Child elements laid out horizontally."),
    gap: z.number().int().min(0).max(4).optional().describe("Gap between children (cells). Default 2."),
  }),
  component: "Row",
});

const Card = defineComponent({
  name: "Card",
  description: "A bordered section grouping related content, with an optional title.",
  props: z.object({
    title: z.string().optional().describe("Short card title."),
    children: z.array(z.any()).describe("Card body elements."),
  }),
  component: "Card",
});

const Title = defineComponent({
  name: "Title",
  description: "A prominent heading.",
  props: z.object({
    text: z.string().describe("Heading text."),
    level: z.enum(["h1", "h2", "h3"]).optional().describe("Visual level. Default h2."),
  }),
  component: "Title",
});

const Text = defineComponent({
  name: "Text",
  description: "A plain text paragraph. Keep it short and scannable.",
  props: z.object({
    text: z.string().describe("Text content."),
    tone: z.enum(["default", "muted", "success", "warning", "error"]).optional().describe("Optional tone."),
  }),
  component: "Text",
});

const Badge = defineComponent({
  name: "Badge",
  description: "A small status/tag label.",
  props: z.object({
    text: z.string().describe("Label text."),
    tone: z
      .enum(["neutral", "info", "success", "warning", "error"])
      .optional()
      .describe("Visual tone. Default neutral."),
  }),
  component: "Badge",
});

const KeyValue = defineComponent({
  name: "KeyValue",
  description: "A compact list of label/value pairs.",
  props: z.object({
    items: z
      .array(
        z.object({
          label: z.string().describe("Label."),
          value: z.string().describe("Value."),
        }),
      )
      .describe("Rows to display."),
  }),
  component: "KeyValue",
});

const Table = defineComponent({
  name: "Table",
  description: "A small table for structured data. Keep columns/rows compact for terminal width.",
  props: z.object({
    columns: z.array(z.string()).describe("Column headers."),
    rows: z.array(z.array(z.string())).describe("Rows, each matching columns length."),
    caption: z.string().optional().describe("Optional caption."),
  }),
  component: "Table",
});

const List = defineComponent({
  name: "List",
  description: "A bullet or numbered list.",
  props: z.object({
    items: z.array(z.string()).describe("List items."),
    ordered: z.boolean().optional().describe("Numbered when true. Default false."),
  }),
  component: "List",
});

const Divider = defineComponent({
  name: "Divider",
  description: "A visual separator.",
  props: z.object({}),
  component: "Divider",
});

const Callout = defineComponent({
  name: "Callout",
  description: "A highlighted note for important information.",
  props: z.object({
    text: z.string().describe("Message text."),
    tone: z.enum(["info", "success", "warning", "error"]).optional().describe("Tone. Default info."),
    title: z.string().optional().describe("Optional short title."),
  }),
  component: "Callout",
});

const CodeBlock = defineComponent({
  name: "CodeBlock",
  description:
    "A block of literal code or command output. Use ONLY for actual code/commands/logs/output. Do NOT use it to draw diagrams, pipelines, flows, trees, timelines, tables, or hierarchies — use Steps, Tree, Table, List, KeyValue, or Cards for those instead.",
  props: z.object({
    code: z.string().describe("Code content."),
    language: z.string().optional().describe("Language label (e.g. bash, json, ts)."),
  }),
  component: "CodeBlock",
});

const BarChart = defineComponent({
  name: "BarChart",
  description:
    "A simple horizontal bar chart for comparing a few numeric values (rendered as ASCII bars).",
  props: z.object({
    title: z.string().optional().describe("Chart title."),
    data: z
      .array(
        z.object({
          label: z.string().describe("Bar label."),
          value: z.number().describe("Numeric value."),
        }),
      )
      .describe("Data points (keep to a small number)."),
  }),
  component: "BarChart",
});

const Image = defineComponent({
  name: "Image",
  description:
    "Displays an image in the terminal (Kitty graphics/Sixel/block fallback). Prefer a URL source; local file paths are also supported.",
  props: z.object({
    src: z.string().describe("Image source: HTTP(S) URL preferred, or a local file path."),
    alt: z.string().optional().describe("Short description/caption for the image."),
    width: z.number().int().min(4).max(120).optional().describe("Width in terminal cells. Default 40."),
    height: z.number().int().min(2).max(60).optional().describe("Height in terminal cells. Default 15."),
    fit: z.enum(["fit", "cover", "fill"]).optional().describe("How the image fits. Default fit."),
  }),
  component: "Image",
});

const Point = defineComponent({
  name: "Point",
  description: "A single data point for charts (label + numeric value).",
  props: z.object({
    label: z.string().describe("X-axis/category label."),
    value: z.number().describe("Numeric value."),
  }),
  component: "Point",
});

const LineChart = defineComponent({
  name: "LineChart",
  description: "Simple terminal line chart for a sequence of numeric values.",
  props: z.object({
    title: z.string().optional().describe("Chart title."),
    data: z.array(z.object({ label: z.string(), value: z.number() })).describe("Data points in order."),
    height: z.number().int().min(4).max(20).optional().describe("Plot height in rows. Default 8."),
  }),
  component: "LineChart",
});

const AreaChart = defineComponent({
  name: "AreaChart",
  description: "Simple terminal area chart for a sequence of numeric values (filled under line).",
  props: z.object({
    title: z.string().optional().describe("Chart title."),
    data: z.array(z.object({ label: z.string(), value: z.number() })).describe("Data points in order."),
    height: z.number().int().min(4).max(20).optional().describe("Plot height in rows. Default 8."),
  }),
  component: "AreaChart",
});

const PieChart = defineComponent({
  name: "PieChart",
  description: "Simple terminal pie/breakdown chart showing proportions.",
  props: z.object({
    title: z.string().optional().describe("Chart title."),
    slices: z.array(z.object({ label: z.string(), value: z.number() })).describe("Slices with numeric values."),
  }),
  component: "PieChart",
});

const Progress = defineComponent({
  name: "Progress",
  description: "A progress bar showing completion.",
  props: z.object({
    label: z.string().optional().describe("Label."),
    value: z.number().describe("Current value."),
    max: z.number().optional().describe("Maximum value. Default 100."),
    tone: z.enum(["neutral", "info", "success", "warning", "error"]).optional().describe("Bar tone."),
  }),
  component: "Progress",
});

const Metric = defineComponent({
  name: "Metric",
  description: "A KPI/stat block with a prominent value, label, and optional delta.",
  props: z.object({
    label: z.string().describe("Metric name."),
    value: z.string().describe("Primary value (formatted string, e.g. '$114.5B', '99.9%')."),
    delta: z.string().optional().describe("Change indicator (e.g. '+11.7% YoY', '-2.1%')."),
    tone: z.enum(["neutral", "info", "success", "warning", "error"]).optional().describe("Tone for delta/value accent."),
    helpText: z.string().optional().describe("Small supporting text."),
  }),
  component: "Metric",
});

const StackedBar = defineComponent({
  name: "StackedBar",
  description: "A horizontal stacked bar showing part-to-whole composition.",
  props: z.object({
    title: z.string().optional().describe("Chart title."),
    segments: z.array(z.object({
      label: z.string().describe("Segment label."),
      value: z.number().describe("Segment value."),
      tone: z.enum(["neutral", "info", "success", "warning", "error"]).optional().describe("Segment tone."),
    })).describe("Segments in order."),
  }),
  component: "StackedBar",
});

const Sparkline = defineComponent({
  name: "Sparkline",
  description: "A compact inline trend chart.",
  props: z.object({
    label: z.string().optional().describe("Label."),
    data: z.array(z.number()).describe("Numeric values in order."),
    tone: z.enum(["neutral", "info", "success", "warning", "error"]).optional().describe("Tone."),
  }),
  component: "Sparkline",
});

const Steps = defineComponent({
  name: "Steps",
  description: "A timeline/step list showing progress through stages.",
  props: z.object({
    title: z.string().optional().describe("Title."),
    steps: z.array(z.object({
      title: z.string().describe("Step name."),
      status: z.enum(["pending", "active", "done", "error"]).describe("Step status."),
      detail: z.string().optional().describe("Optional detail."),
    })).describe("Steps in order."),
  }),
  component: "Steps",
});

const TreeNode: z.ZodType<any> = z.lazy(() => z.object({
  label: z.string().describe("Node label."),
  children: z.array(TreeNode).optional().describe("Child nodes."),
}));

const Tree = defineComponent({
  name: "Tree",
  description: "A hierarchical tree view.",
  props: z.object({
    title: z.string().optional().describe("Title."),
    nodes: z.array(TreeNode).describe("Root nodes."),
  }),
  component: "Tree",
});

// ─── Library ────────────────────────────────────────────────────────────────

export const library = createLibrary({
  root: "Root",
  components: [
    Root,
    Row,
    Card,
    Title,
    Text,
    Badge,
    KeyValue,
    Table,
    List,
    Divider,
    Callout,
    CodeBlock,
    BarChart,
    Image,
    Point,
    LineChart,
    AreaChart,
    PieChart,
    Progress,
    Metric,
    StackedBar,
    Sparkline,
    Steps,
    Tree,
  ],
  componentGroups: [
    { name: "Layout", components: ["Root", "Row", "Card", "Divider"] },
    { name: "Typography", components: ["Title", "Text", "Badge", "Callout", "CodeBlock"] },
    { name: "Data", components: ["KeyValue", "Table", "List", "BarChart", "Point", "LineChart", "AreaChart", "PieChart", "Progress", "Metric", "StackedBar", "Sparkline", "Steps", "Tree"] },
    { name: "Media", components: ["Image"] },
  ],
});

export const promptOptions: PromptOptions = {
  preamble:
    "You produce terminal-friendly UI answers for OpenCode. Your output is rendered in a terminal (not a browser), so keep content compact, scannable, and text-first.",
  additionalRules: [
    "Use ONLY the components listed in this prompt. Never invent components, props, styles, HTML, links, or actions.",
    "The root element must be Root.",
    "Output a single ```openui fenced code block containing the OpenUI Lang program. Do not include any prose before or after the block.",
    "Do not use Query, Mutation, tool calls, actions, $state, or event handlers. Produce static display UI only.",
    "Keep tables small (few columns/rows) to fit terminal width. Prefer List/KeyValue when data is narrow.",
    "Use BarChart only for simple numeric comparisons (<= 8 bars).",
    "CodeBlock is ONLY for literal code, shell commands, logs, or raw command output. NEVER use CodeBlock to draw ASCII-art diagrams, pipelines, architectures, flows, trees, timelines, or tables — that renders as plain text and reads badly. Express structure natively instead: Steps for ordered pipelines/stages, Tree for hierarchies/branching, Table for stage-by-stage breakdowns, KeyValue for specs/params, List for sequences, Card/KeyValue for details. Put prose explanations in Text/Callout, not in CodeBlock.",
    "For Image, prefer an HTTP(S) URL source; local file paths are also allowed. Always include a short alt/caption when useful.",
    "Do not emit OpenUI Lang in reasoning; only in the final openui code block.",
  ],
  examples: [
    `\`\`\`openui
root = Root([
  Title("Deploy status", "h1"),
  KeyValue([{ label: "Service", value: "api" }, { label: "Version", value: "1.4.2" }]),
  Callout("All checks passed.", "success", "Healthy"),
  Table(["Check", "Status"], [["Build", "pass"], ["Tests", "pass"], ["Lint", "pass"]])
])
\`\`\``,
    `\`\`\`openui
root = Root([
  Title("Data pipeline", "h1"),
  Text("Generate audio, QC it, then cache latents for training. Structure is shown natively, not as ASCII art.", "muted"),
  Steps("Pipeline", [
    { title: "Generate", status: "done", detail: "5,040 clips @ 48 kHz from 252 prompts" },
    { title: "Quality check", status: "active", detail: "WER, speaker similarity, clipping/silence" },
    { title: "Encode latents", status: "pending", detail: "16 kHz -> 25 Hz, 64-d per frame" },
    { title: "Train student", status: "pending", detail: "latent-space training, decoder frozen" }
  ]),
  Tree("Artifacts", [
    { label: "kaggle_out/run1", children: [
      { label: "clips (FLAC 48 kHz)" },
      { label: "qc/metrics.json" },
      { label: "latents (fp16 memmap)" }
    ] }
  ]),
  Table(["Stage", "Input", "Output"], [
    ["Generate", "252 prompts x 4 styles", "5,040 clips"],
    ["QC", "clips", "pass/fail + scores"],
    ["Encode", "48 kHz audio", "64-d latents @ 25 Hz"]
  ])
])
\`\`\``,
  ],
};
