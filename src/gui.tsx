import { createParser } from "@openuidev/lang-core";
import { CodeBlock, Plugin } from "@opencode/plugin/gui";
import { For, Show } from "solid-js";
import { library } from "./library";

type AnyNode = { type?: string; typeName?: string; props?: Record<string, unknown> };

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
function toneColor(tone: string | undefined): string {
  const t = asString(tone, "default");
  const map: Record<string, string> = {
    default: "inherit",
    muted: "color-mix(in srgb, currentColor 65%, transparent)",
    neutral: "color-mix(in srgb, currentColor 65%, transparent)",
    info: "var(--color-info, #6ea8fe)",
    success: "var(--color-success, #7ee787)",
    warning: "var(--color-warning, #f2cc60)",
    error: "var(--color-error, #ff7b72)",
  };
  return map[t] ?? "inherit";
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
    if (kids.length > 0) out.push(...renderTreeNodes(kids, prefix ? prefix + (last ? "   " : "│  ") : "  "));
  });
  return out;
}

const box = { border: "1px solid color-mix(in srgb, currentColor 18%, transparent)", "border-radius": "8px", padding: "10px 12px", background: "color-mix(in srgb, currentColor 3%, transparent)" } as const;
const muted = { color: "color-mix(in srgb, currentColor 65%, transparent)" } as const;

function NodeView(props: { node: unknown }) {
  const n = () => props.node as any;
  if (n() == null) return null;
  if (typeof n() === "string" || typeof n() === "number" || typeof n() === "boolean") return <div>{String(n())}</div>;
  if (!isElement(n())) return <div style={muted}>[unsupported] {safeJson(n())}</div>;
  const p = () => (n().props ?? {}) as Record<string, unknown>;
  const kids = () => asArray(p().children);

  switch (n().typeName) {
    case "Root":
      return <div style={{ display: "flex", "flex-direction": "column", gap: "10px" }}><For each={kids()}>{(c) => <NodeView node={c} />}</For></div>;
    case "Row":
      return <div style={{ display: "flex", gap: `${Math.max(0, Math.min(4, asNumber(p().gap, 2))) * 8}px`, "flex-wrap": "wrap" }}><For each={kids()}>{(c) => <div style={{ flex: "1 1 180px", "min-width": "0" }}><NodeView node={c} /></div>}</For></div>;
    case "Card":
      return <div style={box}><Show when={p().title}><div style={{ "font-weight": "600", "margin-bottom": "6px" }}>{asString(p().title)}</div></Show><div style={{ display: "flex", "flex-direction": "column", gap: "6px" }}><For each={kids()}>{(c) => <NodeView node={c} />}</For></div></div>;
    case "Title": {
      const level = asString(p().level, "h2");
      const size = level === "h1" ? "1.2rem" : level === "h2" ? "1.05rem" : "0.95rem";
      return <div style={{ "font-weight": "700", "font-size": size }}>{asString(p().text)}</div>;
    }
    case "Text":
      return <div style={{ color: toneColor(asString(p().tone, "default")) }}>{asString(p().text)}</div>;
    case "Badge":
      return <span style={{ display: "inline-block", padding: "1px 8px", "border-radius": "999px", border: "1px solid color-mix(in srgb, currentColor 20%, transparent)", color: toneColor(asString(p().tone, "neutral")), "font-size": "0.85em" }}>{asString(p().text)}</span>;
    case "KeyValue":
      return <div style={{ display: "grid", "grid-template-columns": "minmax(80px, 180px) 1fr", gap: "4px 10px" }}><For each={asArray<any>(p().items)}>{(it) => <><div style={muted}>{asString(it?.label)}</div><div>{asString(it?.value)}</div></>}</For></div>;
    case "Table": {
      const cols = asArray<string>(p().columns).map(String);
      const rows = asArray<any[]>(p().rows).map((r) => asArray(r).map((c) => String(c ?? "")));
      return <div><Show when={p().caption}><div style={{ ...muted, "margin-bottom": "4px" }}>{asString(p().caption)}</div></Show><table style={{ width: "100%", "border-collapse": "collapse", "font-size": "0.92em" }}><thead><tr><For each={cols}>{(c) => <th style={{ "text-align": "left", padding: "4px 6px", "border-bottom": "1px solid color-mix(in srgb, currentColor 20%, transparent)" }}>{c}</th>}</For></tr></thead><tbody><For each={rows}>{(r) => <tr><For each={cols}>{(_, i) => <td style={{ padding: "4px 6px", "border-bottom": "1px solid color-mix(in srgb, currentColor 10%, transparent)" }}>{r[i()] ?? ""}</td>}</For></tr>}</For></tbody></table></div>;
    }
    case "List":
      return asString(p().ordered) === "true" || p().ordered === true
        ? <ol style={{ margin: "0", "padding-left": "20px" }}><For each={asArray<any>(p().items)}>{(it) => <li>{String(it)}</li>}</For></ol>
        : <ul style={{ margin: "0", "padding-left": "20px" }}><For each={asArray<any>(p().items)}>{(it) => <li>{String(it)}</li>}</For></ul>;
    case "Divider":
      return <hr style={{ border: "0", "border-top": "1px solid color-mix(in srgb, currentColor 18%, transparent)", margin: "4px 0" }} />;
    case "Callout": {
      const tone = asString(p().tone, "info");
      return <div style={{ ...box, "border-color": `color-mix(in srgb, ${toneColor(tone)} 40%, transparent)` }}><Show when={p().title}><div style={{ "font-weight": "600", color: toneColor(tone) }}>{asString(p().title)}</div></Show><div>{asString(p().text)}</div></div>;
    }
    case "CodeBlock":
      return <div style={{ ...box, "overflow-x": "auto" }}><Show when={p().language}><div style={{ ...muted, "font-size": "0.8em", "margin-bottom": "4px" }}>{asString(p().language)}</div></Show><pre style={{ margin: "0", "white-space": "pre", "font-size": "0.88em", "font-family": "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace", "line-height": "1.45" }}><code>{asString(p().code)}</code></pre></div>;
    case "BarChart": {
      const data = asArray<any>(p().data).map((d) => ({ label: asString(d?.label), value: asNumber(d?.value, 0) }));
      const max = Math.max(1, ...data.map((d) => d.value));
      return <div style={{ display: "flex", "flex-direction": "column", gap: "6px" }}><Show when={p().title}><div style={{ "font-weight": "600" }}>{asString(p().title)}</div></Show><For each={data}>{(d) => <div style={{ display: "grid", "grid-template-columns": "100px 1fr 50px", gap: "8px", "align-items": "center" }}><div style={muted}>{d.label}</div><div style={{ background: "color-mix(in srgb, currentColor 10%, transparent)", "border-radius": "4px", overflow: "hidden" }}><div style={{ width: `${(d.value / max) * 100}%`, background: toneColor("info"), height: "10px", "border-radius": "4px" }} /></div><div>{String(d.value)}</div></div>}</For></div>;
    }
    case "Image":
      return <div style={{ display: "flex", "flex-direction": "column", gap: "4px" }}><Show when={p().alt}><div style={muted}>{asString(p().alt)}</div></Show><img src={asString(p().src)} alt={asString(p().alt)} style={{ "max-width": "100%", width: `${Math.max(4, Math.min(120, asNumber(p().width, 40))) * 8}px`, height: "auto", "border-radius": "6px", border: "1px solid color-mix(in srgb, currentColor 15%, transparent)" }} /><div style={{ ...muted, "font-size": "0.8em", "word-break": "break-all" }}>{asString(p().src)}</div></div>;
    case "Metric":
      return <div style={{ display: "flex", "flex-direction": "column", gap: "2px" }}><div style={muted}>{asString(p().label)}</div><div style={{ display: "flex", gap: "8px", "align-items": "baseline" }}><div style={{ "font-size": "1.3rem", "font-weight": "700" }}>{asString(p().value)}</div><Show when={p().delta}><div style={{ color: toneColor(asString(p().tone, "neutral")) }}>{asString(p().delta)}</div></Show></div><Show when={p().helpText}><div style={muted}>{asString(p().helpText)}</div></Show></div>;
    case "Progress": {
      const value = asNumber(p().value, 0); const max = Math.max(1, asNumber(p().max, 100)); const pct = Math.max(0, Math.min(100, (value / max) * 100));
      return <div><Show when={p().label}><div style={muted}>{asString(p().label)}</div></Show><div style={{ display: "flex", gap: "8px", "align-items": "center" }}><div style={{ flex: "1", background: "color-mix(in srgb, currentColor 10%, transparent)", "border-radius": "999px", overflow: "hidden", height: "10px" }}><div style={{ width: `${pct}%`, background: toneColor(asString(p().tone, "info")), height: "100%" }} /></div><div style={muted}>{Math.round(pct)}% ({value}/{max})</div></div></div>;
    }
    case "Point":
      return <div>{asString(p().label)}: {String(asNumber(p().value, 0))}</div>;
    case "LineChart":
    case "AreaChart": {
      const data = toPoints(p().data);
      const max = Math.max(1, ...data.map((d) => d.value));
      return <div style={{ display: "flex", "flex-direction": "column", gap: "6px" }}><Show when={p().title}><div style={{ "font-weight": "600" }}>{asString(p().title)}</div></Show><div style={{ display: "flex", "align-items": "flex-end", gap: "6px", height: "120px", padding: "8px 0" }}><For each={data}>{(d) => <div style={{ flex: "1", display: "flex", "flex-direction": "column", "align-items": "center", gap: "4px" }}><div style={{ width: "100%", background: toneColor("info"), opacity: n().typeName === "AreaChart" ? "0.35" : "0.8", height: `${Math.max(2, (d.value / max) * 90)}px`, "border-radius": "3px" }} /><div style={{ ...muted, "font-size": "0.75em" }}>{d.label}</div></div>}</For></div></div>;
    }
    case "PieChart": {
      const slices = toPoints(p().slices);
      const total = slices.reduce((s, d) => s + Math.max(0, d.value), 0) || 1;
      const colors = [toneColor("info"), toneColor("success"), toneColor("warning"), toneColor("error"), "color-mix(in srgb, currentColor 55%, transparent)"];
      return <div style={{ display: "flex", "flex-direction": "column", gap: "6px" }}><Show when={p().title}><div style={{ "font-weight": "600" }}>{asString(p().title)}</div></Show><div style={{ display: "flex", height: "12px", "border-radius": "999px", overflow: "hidden" }}><For each={slices}>{(s, i) => <div style={{ width: `${(Math.max(0, s.value) / total) * 100}%`, background: colors[i() % colors.length] }} />}</For></div><For each={slices}>{(s, i) => { const pct = ((Math.max(0, s.value) / total) * 100).toFixed(1); return <div style={{ display: "flex", gap: "8px", "align-items": "center" }}><span style={{ width: "10px", height: "10px", "border-radius": "2px", background: colors[i() % colors.length], display: "inline-block" }} /><span>{s.label}</span><span style={muted}>{pct}% ({s.value})</span></div>; }}</For></div>;
    }
    case "Sparkline": {
      const values = asArray<any>(p().data).map((v) => asNumber(v, 0));
      return <div style={{ display: "flex", gap: "8px", "align-items": "center" }}><Show when={p().label}><span style={muted}>{asString(p().label)}</span></Show><span style={{ color: toneColor(asString(p().tone, "info")), "font-size": "1.1em" }}>{sparkline(values)}</span><Show when={values.length}><span style={muted}>{String(values[values.length - 1])}</span></Show></div>;
    }
    case "Steps": {
      const steps = asArray<any>(p().steps);
      const icon = (s: string) => s === "done" ? "✓" : s === "active" ? "●" : s === "error" ? "✗" : "○";
      const tone = (s: string) => s === "done" ? "success" : s === "active" ? "info" : s === "error" ? "error" : "muted";
      return <div style={{ display: "flex", "flex-direction": "column", gap: "4px" }}><Show when={p().title}><div style={{ "font-weight": "600" }}>{asString(p().title)}</div></Show><For each={steps}>{(s) => <div style={{ display: "flex", gap: "8px", "align-items": "baseline" }}><span style={{ color: toneColor(tone(asString(s?.status))) }}>{icon(asString(s?.status))}</span><span>{asString(s?.title)}</span><Show when={s?.detail}><span style={muted}>— {asString(s?.detail)}</span></Show></div>}</For></div>;
    }
    case "StackedBar": {
      const segments = asArray<any>(p().segments).map((s) => ({ label: asString(s?.label), value: asNumber(s?.value, 0), tone: asString(s?.tone, "neutral") }));
      const total = segments.reduce((s, d) => s + Math.max(0, d.value), 0) || 1;
      const colors = [toneColor("info"), toneColor("success"), toneColor("warning"), toneColor("error"), "color-mix(in srgb, currentColor 55%, transparent)"];
      return <div style={{ display: "flex", "flex-direction": "column", gap: "6px" }}><Show when={p().title}><div style={{ "font-weight": "600" }}>{asString(p().title)}</div></Show><div style={{ display: "flex", height: "14px", "border-radius": "999px", overflow: "hidden" }}><For each={segments}>{(s, i) => <div style={{ width: `${(Math.max(0, s.value) / total) * 100}%`, background: colors[i() % colors.length] }} />}</For></div><For each={segments}>{(s, i) => { const pct = ((Math.max(0, s.value) / total) * 100).toFixed(1); return <div style={{ display: "flex", gap: "8px", "align-items": "center" }}><span style={{ width: "10px", height: "10px", "border-radius": "2px", background: colors[i() % colors.length], display: "inline-block" }} /><span>{s.label}</span><span style={muted}>{pct}% ({s.value})</span></div>; }}</For></div>;
    }
    case "Tree": {
      const lines = renderTreeNodes(asArray<any>(p().nodes));
      return <div><Show when={p().title}><div style={{ "font-weight": "600", "margin-bottom": "4px" }}>{asString(p().title)}</div></Show><pre style={{ margin: "0", "font-family": "inherit", "white-space": "pre-wrap" }}>{lines.join("\n")}</pre></div>;
    }
    default:
      return <div style={{ ...box, "border-color": toneColor("warning") }}><div style={{ color: toneColor("warning"), "font-weight": "600" }}>Unsupported component: {asString(n().typeName, "unknown")}</div><pre style={{ margin: "0", ...muted }}>{safeJson(p())}</pre></div>;
  }
}

function RenderOpenUI(props: { code: string }) {
  const parser = createParser(library.toJSONSchema() as any);
  let result: any;
  try { result = parser.parse(props.code); } catch (e) {
    return <div style={{ ...box, "border-color": toneColor("error") }}><div style={{ color: toneColor("error"), "font-weight": "600" }}>OpenUI parse error</div><pre style={{ margin: "0", ...muted }}>{String((e as any)?.message ?? e)}</pre></div>;
  }
  const errors = asArray<any>(result?.meta?.errors);
  if (!result?.root || errors.length > 0) {
    return <div style={{ ...box, "border-color": toneColor("warning") }}><div style={{ color: toneColor("warning"), "font-weight": "600" }}>OpenUI output invalid for allowed library</div><For each={errors.slice(0, 4)}>{(e: any) => <div style={muted}>- {asString(e?.message, safeJson(e))}</div>}</For></div>;
  }
  return <div style={{ ...box, padding: "12px" }}><NodeView node={result.root} /></div>;
}

export default Plugin.define({
  setup(ctx) {
    ctx.add(CodeBlock, {
      languages: ["openui"],
      render: (props) => <RenderOpenUI code={props.code} />,
    });
  },
});
