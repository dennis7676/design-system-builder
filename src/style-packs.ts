import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parseOklch } from "./color.js";
import type { BrandJson } from "./brand-schema.js";
import type { Conflict, Recipe } from "./recipe-selection.js";
import { packageRootDir } from "./package-paths.js";
import type { StyleCheck } from "./style-checks.js";

export interface Range { min: number; max: number }
interface Constraint extends Range { default: number }
type Evidence = "primary" | "secondary" | "convention" | "hypothesis";
type Family = "sans" | "mono" | "serif";

export interface StylePack {
  id: string;
  version: string;
  name: string;
  name_ko: string;
  summary: string;
  evidence: Evidence;
  sources: { kind: "url" | "repo" | "convention"; ref: string; label: string }[];
  principles: { id: string; rule: string; question: string; evidence: Evidence }[];
  tokenConstraints: {
    evidence: "convention";
    radiusPx: Constraint;
    borderPx: Constraint;
    actionBorderPx: Constraint;
    shadowOffsetPx: Constraint;
    shadowBlurPx: Constraint;
    h1Body: Constraint;
    displayBody: Constraint;
    maxFamilies: number;
    headline: Family;
    body: Family;
  };
  surfaceColors?: { evidence: "convention"; values: Record<string, string> };
  palettePolicy: "inherit" | "constrain";
  palette?: Record<"white" | "paper" | "gray" | "black" | "red" | "blue" | "yellow", string> & {
    evidence: "convention";
    ranges: { neutralMaxChroma: number; primaryMinChroma: number; hues: [number, number][] };
  };
  layout: { grid: string; alignment: string; skeletons: NonNullable<Recipe["skeleton"]>[] };
  checks: StyleCheck[];
  a11yNotes: string[];
  composes?: [string, string];
  resolutions?: string[];
}

const directory = join(packageRootDir(), "references/styles");

function filenames(): string[] {
  return readdirSync(directory).filter(name => /^[a-z-]+\.json$/.test(name) && name !== "schema.json").sort();
}

function readPack(name: string): StylePack {
  return JSON.parse(readFileSync(join(directory, name), "utf8")) as StylePack;
}

export function listStyles(): StylePack[] {
  return filenames().map(readPack);
}

// Resolve identifiers from the package inventory, never as caller-provided paths.
export function findStyle(id: string): StylePack | undefined {
  if (typeof id !== "string") return undefined;
  const file = filenames().find(name => name === id + ".json");
  return file === undefined ? undefined : readPack(file);
}

export function getStyle(id: string): StylePack {
  const pack = findStyle(id);
  if (!pack) throw new Error(`Unknown style '${id}'. Use styles list.`);
  return pack;
}

export function compatibleColor(palette: NonNullable<StylePack["palette"]>, neutral: boolean, value: unknown): boolean {
  const color = typeof value === "string" && parseOklch(value);
  if (!color || color.L < 0 || color.L > 1 || color.C < 0) return false;
  const { neutralMaxChroma, primaryMinChroma, hues } = palette.ranges;
  return neutral ? color.C <= neutralMaxChroma
    : color.C >= primaryMinChroma && hues.some(([start, end]) => color.H >= start && color.H <= end);
}

export function needsStylePalette(pack: StylePack, recipe: Recipe): boolean {
  const palette = pack.palette;
  if (!palette) return false;
  const primitive = recipe.base?.primitive as { color?: Record<string, Record<string, { $value: unknown }>> } | undefined;
  const colors = primitive?.color;
  return !colors?.neutral || Object.entries(colors).some(([key, scale]) =>
    Object.values(scale).some(leaf => !compatibleColor(palette, key === "neutral", leaf.$value)));
}

export function styleConflicts(brand: BrandJson, recipe: Recipe): Conflict[] {
  const id = brand.style;
  if (id === undefined) return [];
  if (Array.isArray(id) || (typeof id === "string" && id.includes("+"))) {
    return [{ code: "style-composition-forbidden", message: "Choose a single published pack, including named combinations." }];
  }
  const pack = findStyle(id);
  if (!pack) return [{ code: "style-unknown", message: "Choose an id from styles list." }];
  const conflicts: Conflict[] = [];
  if (pack.palettePolicy === "constrain") {
    if (needsStylePalette(pack, recipe) && brand.acceptStylePalette !== id) {
      conflicts.push({ code: "style-palette-conflict", message: `Review the replacement palette and set acceptStylePalette to "${id}".` });
    } else if (brand.overrides?.["visual.accent"] !== undefined) {
      conflicts.push({ code: "style-palette-conflict", message: "Omit visual.accent to preserve the constrained palette." });
    }
    if (brand.edges?.length) conflicts.push({ code: "style-edge-conflict", message: "Bauhaus needs flat surfaces. Omit glass and grain." });
  }
  return conflicts;
}
