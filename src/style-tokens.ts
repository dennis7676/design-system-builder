import { leadingFamily } from "./font-families.js";
import type { LeafToken, TokenGroup, TokensDocument } from "./tokens-schema.js";
import { isDimensionIntent } from "./tokens-schema.js";
import { compatibleColor, type Range, type StylePack } from "./style-packs.js";

type Leaves = Map<string, LeafToken>;
const web = "target-only:web";

function dimensions(pack: StylePack) {
  const c = pack.tokenConstraints;
  return { border: c.borderPx, actionBorder: c.actionBorderPx, offset: c.shadowOffsetPx, blur: c.shadowBlurPx };
}

function paletteBindings(pack: StylePack, leaves: Leaves, replace: boolean): Record<string, string> {
  const p = pack.palette;
  if (!p) return Object.fromEntries(Object.entries(pack.surfaceColors?.values ?? {})
    .map(([name, color]) => ["semantic.style." + name, color]));
  const shapes = { "semantic.style.red": p.red, "semantic.style.yellow": p.yellow };
  if (!replace) return shapes;
  const primary = leaves.has("primitive.color.blue.600") ? "blue" : leaves.has("primitive.color.brand.600") ? "brand" : "accent";
  return {
    "primitive.color.neutral.50": p.white,
    "primitive.color.neutral.100": p.paper,
    "primitive.color.neutral.600": p.gray,
    "primitive.color.neutral.900": p.black,
    [`primitive.color.${primary}.600`]: p.blue,
    [`primitive.color.${primary}.700`]: p.red,
    ...(leaves.has("primitive.color.accent.500") ? { "primitive.color.accent.500": p.yellow } : {}),
    ...shapes,
  };
}

function size(leaves: Leaves, key: string): number {
  const v = leaves.get("primitive.font.size." + key)?.$value;
  return isDimensionIntent(v) && v.unit === "abstract" ? v.value : NaN;
}

function family(pack: StylePack, role: string) {
  const c = pack.tokenConstraints;
  if (c.maxFamilies === 1 || c.headline === "mono") return "{primitive.font.family.mono}";
  return `{primitive.font.family.${["body", "caption"].includes(role) ? c.body : c.headline}}`;
}

export function applyStyle(pack: StylePack, base: Pick<TokensDocument, "primitive" | "semantic" | "transformContract">,
  leaves: Leaves, replacePalette: boolean): void {
  const c = pack.tokenConstraints;
  const scale = base.transformContract.dimension?.web?.base ?? 16;
  const style: TokenGroup = {};
  base.semantic.style = style;
  if (c.headline === "serif" && !leaves.has("primitive.font.family.serif")) {
    const font = base.primitive.font as TokenGroup;
    (font.family as TokenGroup).serif = { $type: "fontFamily", $class: "portable", $value: ["Georgia", "Cambria", "serif"] };
  }
  for (const [key, range] of Object.entries(dimensions(pack))) {
    style[key] = { $class: web, $type: "dimension", $value: { value: range.default, unit: "px-base" } };
  }
  for (const [path, value] of Object.entries(paletteBindings(pack, leaves, replacePalette))) {
    if (path.startsWith("semantic.style.")) style[path.split(".")[2]!] = { $type: "color", $class: web, $value: value };
    else leaves.get(path)!.$value = value;
  }
  for (const [path, leaf] of leaves) {
    const v = leaf.$value;
    if (path.startsWith("primitive.radius.") && isDimensionIntent(v)) {
      const factor = v.unit === "abstract" ? scale : 1;
      leaf.$value = { ...v, value: c.radiusPx.default / factor };
    }
    if (/^semantic\.typography\.\w+\.family$/.test(path)) leaf.$value = family(pack, path.split(".")[2]!);
  }
  const body = size(leaves, "body");
  for (const [key, range] of [["heading", c.h1Body], ["display", c.displayBody]] as const) {
    const value = body * range.default;
    leaves.get("primitive.font.size." + key)!.$value = { value, unit: "abstract" };
  }
}

export function styleViolations(pack: StylePack, doc: TokensDocument, leaves: Leaves): string[] {
  const errors: string[] = [];
  const c = pack.tokenConstraints;
  const scale = doc.transformContract.dimension?.web?.base ?? 16;
  const families = new Set<string>();
  const within = (path: string, n: number, range: Range) => {
    if (!(n >= range.min && n <= range.max)) errors.push(path);
  };
  for (const [key, range] of Object.entries(dimensions(pack))) {
    const path = "semantic.style." + key;
    const leaf = leaves.get(path);
    const v = leaf?.$value;
    if (leaf?.$class !== web || leaf.$type !== "dimension" || !isDimensionIntent(v) || v.unit !== "px-base") errors.push(path);
    else within(path, v.value, range);
  }
  if (doc.meta.skeleton !== pack.layout.skeletons[0]) errors.push("meta.skeleton");
  if (pack.palette) {
    for (const [path, leaf] of leaves) {
      if (path.startsWith("primitive.color.") &&
          !compatibleColor(pack.palette, path.startsWith("primitive.color.neutral."), leaf.$value)) errors.push(path);
    }
  }
  for (const [path, value] of Object.entries(paletteBindings(pack, leaves, false))) {
    const leaf = leaves.get(path);
    if (leaf?.$value !== value || (path.startsWith("semantic.style.") && leaf.$class !== web)) errors.push(path);
  }
  // Check the aliases actually consumed by the CSS adapter as well as their anchors.
  for (const [role, anchor] of [["body", "body"], ["h1", "heading"], ["display", "display"]] as const) {
    const prefix = `semantic.typography.${role}`;
    if (leaves.get(prefix + ".size")?.$value !== `{primitive.font.size.${anchor}}`) errors.push(prefix + ".size");
    if (!leaves.has(prefix + ".family")) errors.push(prefix + ".family");
  }
  if (leaves.get("semantic.shape.control")?.$value !== "{primitive.radius.md}") errors.push("semantic.shape.control");
  for (const key of new Set([c.body, c.headline])) {
    const stack = leaves.get(`primitive.font.family.${key}`)?.$value;
    const generic = { mono: "monospace", sans: "sans-serif", serif: "serif" }[key];
    if (!Array.isArray(stack) || leadingFamily(String(stack[0])) !== generic) errors.push(`primitive.font.family.${key}`);
  }
  for (const [path, leaf] of leaves) {
    const v = leaf.$value;
    if (path.startsWith("primitive.radius.")) {
      within(path, isDimensionIntent(v) ? v.value * (v.unit === "abstract" ? scale : 1) : NaN, c.radiusPx);
    }
    if (/^semantic\.typography\.\w+\.family$/.test(path)) {
      if (v !== family(pack, path.split(".")[2]!)) errors.push(path);
      families.add(String(v));
    }
  }
  if (!families.size || families.size > c.maxFamilies) errors.push("semantic.typography");
  within("primitive.font.size.heading", size(leaves, "heading") / size(leaves, "body"), c.h1Body);
  within("primitive.font.size.display", size(leaves, "display") / size(leaves, "body"), c.displayBody);
  return errors;
}
