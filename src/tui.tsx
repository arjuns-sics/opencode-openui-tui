import { createParser } from "@openuidev/lang-core";
import { Plugin } from "@opencode/plugin/tui";
import { library } from "./library";

type AnyNode = {
  type?: string;
  typeName?: string;
  props?: Record<string, unknown>;
  partial?: boolean;
};

type Tone = "default" | "muted" | "info" | "success" | "warning" | "error" | "neutral";

function asString(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : fallback;
}

function asNumber(v: unknown, fallback = 0): number {
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}

function asArray<T = unknown>(v: unknown): T[] {
  return Array.isArray(v) ? (v as T[]) : [];
}

function isElement(v: unknown): v is AnyNode {
  return !!v && typeof v === "object" && (v as AnyNode).type === "element" && typeof (v as AnyNode).typeName === "string";
}

function toneColor(theme: any, tone: Tone | string | undefined): string | undefined {
  const t = asString(tone, "default");
  const map: Record<string, string | undefined> = {
    default: theme?.text?.base,
    muted: theme?.text?.muted,
    neutral: theme?.text?.muted,
    info: theme?.accent?.info ?? theme?.text?.info ?? theme?.accent?.base,
    success: theme?.accent?.success ?? theme?.text?.success,
    warning: theme?.accent?.warning ?? theme?.text?.warning,
    error: theme?.accent?.error ?? theme?.text?.error,
  };
  return map[t] ?? theme?.text?.base;
}

function borderTone(theme: any, tone: Tone | string | undefined): string | undefined {
  const t = asString(tone, "info");
  return toneColor(theme, t) ?? theme?.border?.subtle;
}

function renderNode(node: unknown, theme: any, key: number): any {
  if (node == null) return null;
  if (typeof node === "string" || typeof node === "number" || typeof node === "boolean") {
    return <text fg={theme?.text?.base}>{String(node)}</text>;
  }
  if (!isElement(node)) {
    // Unknown/unsupported structure: show compact JSON so it's visible, not silent.
    return (
      <box flexDirection="row">
        <text fg={theme?.accent?.warning ?? theme?.text?.muted}>[unsupported] </text>
        <text fg={theme?.text?.muted}>{safeJson(node)}</text>
      </box>
    );
  }

  const p = node.props ?? {};
  const children = () => asArray(p.children).map((c, i) => renderNode(c, theme, i));

  switch (node.typeName) {
    case "Root":
      return (
        <box flexDirection="column" gap={1} paddingLeft={1} paddingRight={1}>
          {children()}
        </box>
      );

    case "Row":
      return (
        <box flexDirection="row" gap={Math.max(0, Math.min(4, asNumber(p.gap, 2)))}>
          {children()}
        </box>
      );

    case "Card":
      return (
        <box flexDirection="column" borderStyle="single" borderColor={theme?.border?.subtle} paddingLeft={1} paddingRight={1}>
          {p.title ? <text fg={theme?.accent?.base ?? theme?.text?.strong ?? theme?.text?.base}>{asString(p.title)}</text> : null}
          <box flexDirection="column" gap={0}>
            {children()}
          </box>
        </box>
      );

    case "Title": {
      const level = asString(p.level, "h2");
      const prefix = level === "h1" ? "# " : level === "h2" ? "## " : "### ";
      return <text fg={theme?.text?.strong ?? theme?.text?.base}>{prefix}{asString(p.text)}</text>;
    }

    case "Text":
      return <text fg={toneColor(theme, asString(p.tone, "default"))}>{asString(p.text)}</text>;

    case "Badge": {
      const tone = asString(p.tone, "neutral");
      return <text fg={toneColor(theme, tone)}>({asString(p.text)})</text>;
    }

    case "KeyValue": {
      const items = asArray<{ label?: unknown; value?: unknown }>(p.items);
      const labelW = Math.min(24, items.reduce((m, it) => Math.max(m, asString(it.label).length), 0));
      return (
        <box flexDirection="column">
          {items.map((it, i) => {
            const label = asString(it.label).padEnd(labelW, " ");
            return (
              <box flexDirection="row" gap={1}>
                <text fg={theme?.text?.muted}>{label}</text>
                <text fg={theme?.text?.base}>{asString(it.value)}</text>
              </box>
            );
          })}
        </box>
      );
    }

    case "Table": {
      const cols = asArray<string>(p.columns).map((c) => asString(c));
      const rows = asArray<unknown[]>(p.rows).map((r) => asArray(r).map((c) => asString(c)));
      const widths = cols.map((c, i) => Math.min(28, Math.max(c.length, ...rows.map((r) => (r[i] ?? "").length), 3)));
      const fmt = (cells: string[]) => cells.map((c, i) => (c ?? "").padEnd(widths[i] ?? 3, " ")).join("  ");
      const sep = widths.map((w) => "-".repeat(w)).join("  ");
      return (
        <box flexDirection="column">
          {p.caption ? <text fg={theme?.text?.muted}>{asString(p.caption)}</text> : null}
          <text fg={theme?.accent?.base ?? theme?.text?.strong ?? theme?.text?.base}>{fmt(cols)}</text>
          <text fg={theme?.border?.subtle ?? theme?.text?.muted}>{sep}</text>
          {rows.map((r) => (
            <text fg={theme?.text?.base}>{fmt(r)}</text>
          ))}
        </box>
      );
    }

    case "List": {
      const items = asArray<string>(p.items).map((x) => asString(x));
      const ordered = p.ordered === true;
      return (
        <box flexDirection="column">
          {items.map((item, i) => (
            <text fg={theme?.text?.base}>{ordered ? `${i + 1}. ${item}` : `- ${item}`}</text>
          ))}
        </box>
      );
    }

    case "Divider":
      return <text fg={theme?.border?.subtle ?? theme?.text?.muted}>{"─".repeat(48)}</text>;

    case "Callout": {
      const tone = asString(p.tone, "info");
      const title = asString(p.title);
      return (
        <box flexDirection="column" borderStyle="single" borderColor={borderTone(theme, tone)} paddingLeft={1} paddingRight={1}>
          {title ? <text fg={toneColor(theme, tone)}>{title}</text> : null}
          <text fg={theme?.text?.base}>{asString(p.text)}</text>
        </box>
      );
    }

    case "CodeBlock": {
      const lang = asString(p.language);
      const codeLines = asString(p.code).split("\n");
      return (
        <box flexDirection="column" borderStyle="single" borderColor={theme?.border?.subtle} paddingLeft={1} paddingRight={1}>
          {lang ? <text fg={theme?.text?.muted}>{lang}</text> : null}
          {codeLines.map((line) => (
            <text fg={theme?.text?.base} wrapMode="none">{line.length > 0 ? line : " "}</text>
          ))}
        </box>
      );
    }

    case "BarChart": {
      const data = asArray<{ label?: unknown; value?: unknown }>(p.data);
      const max = Math.max(1, ...data.map((d) => asNumber(d.value, 0)));
      const labelW = Math.min(20, data.reduce((m, d) => Math.max(m, asString(d.label).length), 0));
      return (
        <box flexDirection="column">
          {p.title ? <text fg={theme?.text?.strong ?? theme?.text?.base}>{asString(p.title)}</text> : null}
          {data.map((d) => {
            const label = asString(d.label).padEnd(labelW, " ");
            const value = asNumber(d.value, 0);
            const barLen = Math.max(0, Math.round((value / max) * 24));
            return (
              <box flexDirection="row" gap={1}>
                <text fg={theme?.text?.muted}>{label}</text>
                <text fg={toneColor(theme, "info") ?? theme?.accent?.base ?? theme?.text?.base}>{"█".repeat(barLen)}</text>
                <text fg={theme?.text?.base}>{String(value)}</text>
              </box>
            );
          })}
        </box>
      );
    }

    case "Point": {
      return <text fg={theme?.text?.base}>{asString(p.label)}: {String(asNumber(p.value, 0))}</text>;
    }

    case "LineChart": {
      const data = toPoints(p.data);
      const lines = renderLineArea(data, asNumber(p.height, 8), false);
      return (
        <box flexDirection="column">
          {p.title ? <text fg={theme?.text?.strong ?? theme?.text?.base}>{asString(p.title)}</text> : null}
          {lines.map((l) => <text fg={theme?.text?.base}>{l}</text>)}
        </box>
      );
    }

    case "AreaChart": {
      const data = toPoints(p.data);
      const lines = renderLineArea(data, asNumber(p.height, 8), true);
      return (
        <box flexDirection="column">
          {p.title ? <text fg={theme?.text?.strong ?? theme?.text?.base}>{asString(p.title)}</text> : null}
          {lines.map((l) => <text fg={theme?.text?.base}>{l}</text>)}
        </box>
      );
    }

    case "PieChart": {
      const slices = toPoints(p.slices);
      const lines = renderPie(slices);
      return (
        <box flexDirection="column">
          {p.title ? <text fg={theme?.text?.strong ?? theme?.text?.base}>{asString(p.title)}</text> : null}
          {lines.map((l) => <text fg={theme?.text?.base}>{l}</text>)}
        </box>
      );
    }

    case "Progress": {
      const value = asNumber(p.value, 0);
      const max = Math.max(1, asNumber(p.max, 100));
      const pct = Math.max(0, Math.min(1, value / max));
      const width = 24;
      const filled = Math.round(pct * width);
      const bar = "█".repeat(filled) + "░".repeat(width - filled);
      const label = asString(p.label);
      const tone = asString(p.tone, "info");
      return (
        <box flexDirection="column">
          {label ? <text fg={theme?.text?.muted}>{label}</text> : null}
          <box flexDirection="row" gap={1}>
            <text fg={toneColor(theme, tone)}>{bar}</text>
            <text fg={theme?.text?.base}>{Math.round(pct * 100)}% ({value}/{max})</text>
          </box>
        </box>
      );
    }

    case "Metric": {
      const tone = asString(p.tone, "neutral");
      return (
        <box flexDirection="column">
          <text fg={theme?.text?.muted}>{asString(p.label)}</text>
          <box flexDirection="row" gap={1}>
            <text fg={theme?.text?.strong ?? theme?.text?.base}>{asString(p.value)}</text>
            {p.delta ? <text fg={toneColor(theme, tone)}>{asString(p.delta)}</text> : null}
          </box>
          {p.helpText ? <text fg={theme?.text?.muted}>{asString(p.helpText)}</text> : null}
        </box>
      );
    }

    case "StackedBar": {
      const segments = asArray<any>(p.segments).map((s) => ({ label: asString(s?.label), value: asNumber(s?.value, 0), tone: asString(s?.tone, "neutral") }));
      const total = segments.reduce((s, d) => s + Math.max(0, d.value), 0) || 1;
      const width = 32;
      const blocks = "█▓▒░";
      const bar = segments.map((s, i) => blocks[i % blocks.length].repeat(Math.max(0, Math.round((Math.max(0, s.value) / total) * width)))).join("");
      return (
        <box flexDirection="column">
          {p.title ? <text fg={theme?.text?.strong ?? theme?.text?.base}>{asString(p.title)}</text> : null}
          <text fg={theme?.accent?.base ?? theme?.text?.base}>{bar || "░".repeat(width)}</text>
          {segments.map((s, i) => {
            const pct = ((Math.max(0, s.value) / total) * 100).toFixed(1);
            return <text fg={toneColor(theme, s.tone)}>{`${blocks[i % blocks.length]} ${s.label}: ${s.value} (${pct}%)`}</text>;
          })}
        </box>
      );
    }

    case "Sparkline": {
      const values = asArray<any>(p.data).map((v) => asNumber(v, 0));
      const line = sparkline(values);
      return (
        <box flexDirection="row" gap={1}>
          {p.label ? <text fg={theme?.text?.muted}>{asString(p.label)}</text> : null}
          <text fg={toneColor(theme, asString(p.tone, "info"))}>{line}</text>
          {values.length ? <text fg={theme?.text?.muted}>{String(values[values.length - 1])}</text> : null}
        </box>
      );
    }

    case "Steps": {
      const steps = asArray<any>(p.steps);
      const icon = (s: string) => s === "done" ? "✓" : s === "active" ? "●" : s === "error" ? "✗" : "○";
      const tone = (s: string) => s === "done" ? "success" : s === "active" ? "info" : s === "error" ? "error" : "muted";
      return (
        <box flexDirection="column">
          {p.title ? <text fg={theme?.text?.strong ?? theme?.text?.base}>{asString(p.title)}</text> : null}
          {steps.map((s) => (
            <box flexDirection="row" gap={1}>
              <text fg={toneColor(theme, tone(asString(s?.status)))}>{icon(asString(s?.status))}</text>
              <text fg={theme?.text?.base}>{asString(s?.title)}</text>
              {s?.detail ? <text fg={theme?.text?.muted}>— {asString(s?.detail)}</text> : null}
            </box>
          ))}
        </box>
      );
    }

    case "Tree": {
      const nodes = asArray<any>(p.nodes);
      const lines = renderTreeNodes(nodes);
      return (
        <box flexDirection="column">
          {p.title ? <text fg={theme?.text?.strong ?? theme?.text?.base}>{asString(p.title)}</text> : null}
          {lines.map((l) => <text fg={theme?.text?.base}>{l}</text>)}
        </box>
      );
    }

    case "Image": {
      const src = asString(p.src);
      const width = Math.max(4, Math.min(120, asNumber(p.width, 40)));
      const height = Math.max(2, Math.min(60, asNumber(p.height, 15)));
      const fit = (["fit", "cover", "fill"] as const).includes(p.fit as any) ? (p.fit as "fit" | "cover" | "fill") : "fit";
      if (!src) {
        return <text fg={theme?.accent?.warning ?? theme?.text?.muted}>[Image: missing src]</text>;
      }
      return (
        <box flexDirection="column">
          {p.alt ? <text fg={theme?.text?.muted}>{asString(p.alt)}</text> : null}
          <image source={src} fit={fit} protocol="auto" style={{ width, height }} />
          <text fg={theme?.text?.muted}>{src}</text>
        </box>
      );
    }

    default:
      // Not in our allowed library / not implemented: make it explicit.
      return (
        <box flexDirection="column" borderStyle="single" borderColor={theme?.accent?.warning ?? theme?.border?.subtle} paddingLeft={1}>
          <text fg={theme?.accent?.warning ?? theme?.text?.muted}>Unsupported component: {asString(node.typeName, "unknown")}</text>
          <text fg={theme?.text?.muted}>{safeJson(p)}</text>
        </box>
      );
  }
}

function safeJson(v: unknown): string {
  try {
    const s = JSON.stringify(v);
    return s.length > 240 ? s.slice(0, 237) + "..." : s;
  } catch {
    return String(v);
  }
}

type PointDatum = { label: string; value: number };

function toPoints(v: unknown): PointDatum[] {
  return asArray<any>(v).map((d) => ({ label: asString(d?.label), value: asNumber(d?.value, 0) }));
}

function renderLineArea(data: PointDatum[], height: number, filled: boolean): string[] {
  if (data.length === 0) return ["(no data)"];
  const h = Math.max(3, Math.min(20, Math.floor(height)));
  const vals = data.map((d) => d.value);
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const span = max - min || 1;
  const cols = data.length;
  const grid = Array.from({ length: h }, () => Array.from({ length: cols }, () => " "));
  for (let i = 0; i < cols; i++) {
    const y = Math.round(((vals[i] - min) / span) * (h - 1));
    const row = h - 1 - y;
    if (filled) {
      for (let r = row; r < h; r++) grid[r][i] = r === row ? "●" : "░";
    } else {
      grid[row][i] = "●";
    }
  }
  const lines: string[] = [];
  for (let r = 0; r < h; r++) {
    const yVal = max - (r / Math.max(1, h - 1)) * span;
    const tick = (r === 0 || r === h - 1 || r === Math.floor(h / 2)) ? String(Math.round(yVal)).padStart(6, " ") : "      ";
    lines.push(`${tick} │${grid[r].join(" ")}`);
  }
  lines.push(`       └${"─".repeat(cols * 2 - 1)}`);
  const labels = data.map((d) => d.label.slice(0, 3).padEnd(3, " ")).join(" ");
  lines.push(`         ${labels.slice(0, cols * 4)}`);
  return lines;
}

function renderPie(slices: PointDatum[]): string[] {
  const total = slices.reduce((s, d) => s + Math.max(0, d.value), 0) || 1;
  const blocks = "█▓▒░";
  return slices.map((d, i) => {
    const pct = (Math.max(0, d.value) / total) * 100;
    const bar = blocks[i % blocks.length].repeat(Math.max(1, Math.round(pct / 5)));
    return `${d.label.padEnd(14, " ").slice(0, 14)} ${bar} ${pct.toFixed(1)}% (${d.value})`;
  });
}

function sparkline(values: number[]): string {
  if (values.length === 0) return "";
  const chars = ["▁", "▂", "▃", "▄", "▅", "▆", "▇", "█"];
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  return values.map((v) => chars[Math.round(((v - min) / span) * (chars.length - 1))]).join("");
}

function renderTreeNodes(nodes: any[], prefix = ""): string[] {
  const out: string[] = [];
  nodes.forEach((n, i) => {
    const last = i === nodes.length - 1;
    const branch = prefix ? (last ? "└─ " : "├─ ") : "";
    out.push(`${prefix}${branch}${asString(n?.label)}`);
    const kids = asArray<any>(n?.children);
    if (kids.length > 0) {
      const nextPrefix = prefix ? prefix + (last ? "   " : "│  ") : "  ";
      out.push(...renderTreeNodes(kids, nextPrefix));
    }
  });
  return out;
}

function getTokenContent(token: any): string {
  if (!token) return "";
  if (typeof token === "string") return token;
  return asString(token.content ?? token.text ?? token.raw ?? token.value ?? "");
}

export default Plugin.define({
  id: "openui.tui",
  setup(context) {
    const parser = createParser(library.toJSONSchema() as any);

    const unregister = context.markdown.registerCodeBlockRenderer("openui", (token: any, render: any) => {
      const source = getTokenContent(token).trim();
      if (!source) return render.defaultRender();

      let result: any;
      try {
        result = parser.parse(source);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        return (
          <box flexDirection="column" borderStyle="single" borderColor={context.theme?.accent?.error} paddingLeft={1} paddingRight={1}>
            <text fg={context.theme?.accent?.error}>OpenUI parse error</text>
            <text fg={context.theme?.text?.muted}>{msg}</text>
            <text fg={context.theme?.text?.base}>{source}</text>
          </box>
        );
      }

      const errors = asArray<any>(result?.meta?.errors);
      if (!result?.root || errors.length > 0) {
        return (
          <box flexDirection="column" borderStyle="single" borderColor={context.theme?.accent?.warning} paddingLeft={1} paddingRight={1}>
            <text fg={context.theme?.accent?.warning}>OpenUI output invalid for terminal library</text>
            {errors.slice(0, 4).map((e: any) => (
              <text fg={context.theme?.text?.muted}>- {asString(e?.message, safeJson(e))}</text>
            ))}
            <text fg={context.theme?.text?.muted}>Allowed components: Root, Row, Card, Title, Text, Badge, KeyValue, Table, List, Divider, Callout, CodeBlock, BarChart, Image, Point, LineChart, AreaChart, PieChart, Progress, Metric, StackedBar, Sparkline, Steps, Tree</text>
          </box>
        );
      }

      return (
        <box flexDirection="column" borderStyle="single" borderColor={context.theme?.border?.active ?? context.theme?.border?.subtle} paddingTop={0} paddingBottom={0}>
          <text fg={context.theme?.accent?.base ?? context.theme?.text?.muted}> openui </text>
          {renderNode(result.root, context.theme, 0)}
        </box>
      );
    });

    return unregister;
  },
});
