import type { Range, StylePack } from "./style-packs.js";

export interface StyleElement {
  role: string;
  group?: string;
  rect: { left: number; top: number; width: number; height: number };
  computedStyle: {
    textAlign: string; wordBreak: string; fontSize: number; fontFamily: string;
    fontVariantNumeric: string; gridColumns: number;
    borderWidthMin: number; borderWidthMax: number; borderRadiusMax: number;
    paddingTop: number; paddingRight: number; paddingBottom: number; paddingLeft: number;
    borderWidth: number; borderRadius: number; shadowBlur: number; shadowOffset: number;
    boxShadow: string; backgroundImage: string; padding: number; display: string;
  };
  textMeta: { charCount: number; hasBoxDrawing: boolean };
}

export interface StyleSnapshot {
  viewport: { width: number; height: number };
  lang: string;
  elements: StyleElement[];
}

type Section = "rect" | "computedStyle" | "textMeta";
type Metric = { [S in Section]: `${S}.${keyof StyleElement[S] & string}` }[Section];

export interface StyleCheck {
  id: string;
  principle: string;
  metric: Metric;
  roles: string[];
  op: "range" | "oneOf" | "contains" | "ratio" | "areaRatio" | "spread" | "family" | "emptyFraction";
  threshold: Range | string[];
  langPrefix?: string;
  requiredRoles?: string[];
  sameFamily?: boolean;
  narrow?: { below: number; min: number };
  evidence: "convention";
}

type Observation = string | number | boolean;
export interface StyleResult {
  id: string;
  status: "pass" | "fail" | "not_applicable" | "waived";
  observed: Observation[];
  intent?: string;
}

function measure(check: StyleCheck, group: StyleElement[]): Observation[] {
  const [section, key] = check.metric.split(".") as [Section, string];
  const read = (e: StyleElement) => (e[section] as Record<string, Observation>)[key]!;
  if (check.op === "emptyFraction") {
    const panel = group.find(e => e.role === check.roles[0]);
    const blocks = group.filter(e => e !== panel && e.role !== check.roles[0]);
    if (!panel || !blocks.length) return [];
    const end = Math.max(...blocks.map(e => e.rect.left + e.rect.width));
    return [1 - (end - panel.rect.left) / panel.rect.width];
  }
  if (check.metric === "computedStyle.borderWidthMin") {
    return group.flatMap(({ computedStyle: c }) => [c.borderWidthMin ?? "missing minimum", c.borderWidthMax ?? "missing maximum"]);
  }
  if (check.metric === "computedStyle.paddingTop") {
    const sides = group.flatMap(({ computedStyle: c }) => [c.paddingTop, c.paddingRight, c.paddingBottom, c.paddingLeft]);
    return check.op === "spread" ? [Math.max(...sides) - Math.min(...sides)] : sides;
  }
  if (check.op === "ratio") {
    const first = group.find(e => e.role === check.roles[0]);
    const second = group.find(e => e.role === check.roles[1]);
    return first && second ? [Number(read(first)) / Number(read(second))] : [];
  }
  if (check.op === "spread" || check.op === "areaRatio") {
    if (group.length < 2) return [];
    const values = group.map(e => check.op === "spread" ? Number(read(e)) : e.rect.width * e.rect.height);
    const max = Math.max(...values), min = Math.min(...values);
    return [check.op === "spread" ? max - min : max / min];
  }
  return group.map(read);
}

function matches(check: StyleCheck, value: Observation, width: number): boolean {
  const t = check.threshold;
  if (!Array.isArray(t)) {
    const min = check.narrow && width < check.narrow.below ? check.narrow.min : t.min;
    return typeof value === "number" && value >= min && value <= t.max;
  }
  if (check.op === "oneOf") return t.includes(String(value));
  if (check.op === "family") return t.includes(leadingFamily(String(value)));
  return t.some(part => String(value).includes(part));
}

// Classify the declared first face only. Unknown faces need review.
const firstFace = (stack: string) => stack.split(",")[0]!.trim().replace(/^["']|["']$/g, "").toLowerCase();

export function leadingFamily(stack: string): string {
  const name = firstFace(stack);
  if (/^(mono|monospace|ui-monospace|menlo|monaco|consolas|courier( new)?|.*\bmono(space)?)$/.test(name)) return "monospace";
  if (name === "sans-serif" || name === "ui-sans-serif") return "sans-serif";
  if (/^(serif|ui-serif|georgia|cambria|times( new roman)?|merriweather|cormorant garamond|.*\bserif( .*)?)$/.test(name)) return "serif";
  if (/^(system-ui|-apple-system|arial|helvetica( neue)?|inter|poppins|lexend|nunito|source sans 3|space grotesk|pretendard( variable)?|.*\bsans( .*)?)$/.test(name)) return "sans-serif";
  return "unknown";
}

export function evaluateStyle(snapshot: StyleSnapshot, pack: Pick<StylePack, "checks">,
  options: { waivers?: Record<string, string>; mode?: "strict" | "advisory" } = {}) {
  const results = pack.checks.map((check): StyleResult => {
    const groups = new Map<string, StyleElement[]>();
    if (!check.langPrefix || snapshot.lang.toLowerCase().startsWith(check.langPrefix)) {
      for (const e of snapshot.elements) {
        if (!check.roles.includes(e.role)) continue;
        const key = e.group ?? "";
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key)!.push(e);
      }
    }
    const observed = [...groups.values()].flatMap(group => measure(check, group));
    const id = check.id;
    if (!observed.length) return { id, status: "not_applicable", observed };
    for (const role of check.requiredRoles ?? []) {
      if (!snapshot.elements.some(e => e.role === role)) observed.push("missing role " + role);
    }
    const sameFamily = !check.sameFamily || new Set(observed.map(value => firstFace(String(value)))).size === 1;
    if (sameFamily && observed.every(value => matches(check, value, snapshot.viewport.width))) {
      return { id, status: "pass", observed };
    }
    const intent = options.waivers?.[id]?.trim();
    return intent ? { id, status: "waived", observed, intent } : { id, status: "fail", observed };
  });
  const mode = options.mode ?? "strict";
  const applied = results.filter(r => r.status !== "not_applicable").length;
  return { mode, results, applied, blocking: mode === "strict" && (!applied || results.some(r => r.status === "fail")) };
}

/** Self-contained for page.evaluate(captureStyleSnapshot). Role annotations
 * on application markup take precedence over the demo selectors. */
export function captureStyleSnapshot(options: { selectorMap?: Record<string, string> } = {}): StyleSnapshot {
  const defaults: Record<string, string> = document.querySelector('[data-demo-region="hero"]') ? {
    panel: '[data-demo-region="hero"]',
    title: '[data-demo-region="hero"] h1',
    body: '[data-demo-region="hero"] .lead',
    primary: '[data-demo-region="hero"] .btn-primary',
    label: ".spec-index",
    tile: ".mosaic-hero .mosaic-tile",
    nav: "header nav a, header .brand",
  } : {
    title: "h1, h2", body: "p", panel: "section, article",
    primary: 'button, a[role="button"], a.primary, a.btn-primary, a[data-primary], a.cta',
    nav: "nav a, nav button, nav:not(:has(a, button))",
  };
  const selectors = { ...options.selectorMap };
  for (const [role, selector] of Object.entries(defaults)) selectors[role] ??= selector;
  const elements: StyleElement[] = [];
  const nodes = document.querySelectorAll(["[data-style-role]", ...Object.values(selectors)].join(","));
  for (const el of Array.from(nodes)) {
    const css = getComputedStyle(el);
    const { left, top, width, height } = el.getBoundingClientRect();
    if (!width || !height || css.visibility === "hidden") continue;
    const role = el.getAttribute("data-style-role") ?? Object.keys(selectors).find(k => el.matches(selectors[k]!))!;
    const group = el.closest("[data-style-group]")?.getAttribute("data-style-group") ?? "";
    // Ignore commas inside CSS colors. Record the largest blur and axis offset.
    let shadowBlur = 0, shadowOffset = 0;
    for (const layer of css.boxShadow.split(/,(?![^()]*\))/)) {
      const [x = 0, y = 0, blur = 0] = (layer.match(/-?[\d.]+px/g) ?? []).map(parseFloat);
      shadowBlur = Math.max(shadowBlur, blur);
      shadowOffset = Math.max(shadowOffset, Math.abs(x), Math.abs(y));
    }
    const text = el.textContent ?? "";
    const borders = [css.borderTopWidth, css.borderRightWidth, css.borderBottomWidth, css.borderLeftWidth].map(parseFloat);
    const radii = [css.borderTopLeftRadius, css.borderTopRightRadius, css.borderBottomRightRadius, css.borderBottomLeftRadius]
      .flatMap(pair => pair.split(" ").map((v, axis) => parseFloat(v) * (v.endsWith("%") ? (axis ? height : width) / 100 : 1)));
    const tracks = css.gridTemplateColumns.replace(/\[[^\]]*\]/g, "").trim().split(/\s+/);
    const gridColumns = css.display.includes("grid") ? tracks.filter(t => parseFloat(t) > 0).length : 0;
    elements.push({
      role, ...(group ? { group } : {}), rect: { left, top, width, height },
      computedStyle: {
        textAlign: css.textAlign, wordBreak: css.wordBreak, fontSize: parseFloat(css.fontSize),
        gridColumns, fontVariantNumeric: css.fontVariantNumeric,
        borderWidthMin: Math.min(...borders), borderWidthMax: Math.max(...borders), borderRadiusMax: Math.max(...radii),
        paddingTop: parseFloat(css.paddingTop), paddingRight: parseFloat(css.paddingRight),
        paddingBottom: parseFloat(css.paddingBottom), paddingLeft: parseFloat(css.paddingLeft),
        fontFamily: css.fontFamily, borderWidth: parseFloat(css.borderTopWidth),
        borderRadius: parseFloat(css.borderTopLeftRadius), shadowBlur, shadowOffset,
        boxShadow: css.boxShadow, backgroundImage: css.backgroundImage,
        padding: parseFloat(css.paddingLeft), display: css.display,
      },
      textMeta: { charCount: Array.from(text).length, hasBoxDrawing: /[\u2500-\u257f]/u.test(text) },
    });
  }
  return { viewport: { width: innerWidth, height: innerHeight }, lang: document.documentElement.lang, elements };
}
