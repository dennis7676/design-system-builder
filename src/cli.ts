#!/usr/bin/env node
import { getStyle, needsStylePalette } from "./style-packs.js";
import { stylesCommand } from "./styles-cli.js";
import { existsSync, writeFileSync, mkdirSync, readFileSync, realpathSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { formatHeroAdvisory } from "./hero-advisory.js";
import {
  buildContractJson,
  checkManifest,
  generateDemo,
  generateDesignMd,
  generateStyleguide,
  loadTokens,
  toCssVars,
  toFontsTs,
  toTokensTs,
  webfontImportCss,
} from "./index.js";
import { validateTokens } from "./validator.js";
import { validateBrand, type BrandJson } from "./brand-schema.js";
import { RecipeSelectionError, formatRecipeCandidateTable, loadRecipes, selectRecipe } from "./recipe-selection.js";
import { buildTokens } from "./tokens-builder.js";
import { canGenerate } from "./gate.js";
import type { TokensDocument } from "./tokens-schema.js";
import type { Surfaces } from "./manifest.js";
import { defaultRecipesDir } from "./package-paths.js";

interface GeneratedArtifacts {
  readonly doc: TokensDocument;
  readonly css: string;
  readonly styleguideHtml: string;
  readonly designMd: string;
  readonly demoHtml: string;
  readonly contractJson: string;
}

function main(argv: string[]): number {
  const [cmd, ...rest] = argv;
  if (cmd === "styles") return stylesCommand(rest);
  if (cmd === "generate") return generate(rest);
  if (cmd === "build") return build(rest);
  if (cmd !== "validate") {
    console.error("usage: design-system-builder styles list | show <id> | check --pack <id> --snapshot <file> [--waivers <file>] [--mode strict|advisory]");
    console.error("   or: design-system-builder validate <tokens.json> [--check-manifest]");
    console.error("   or: design-system-builder generate <tokens.json> [--out-dir <dir>]");
    console.error("   or: design-system-builder build <brand.json> [--recipes <dir>] [--out <tokens.json>] [--confirm]");
    return 2;
  }
  const file = rest.find((a) => !a.startsWith("--"));
  if (!file) {
    console.error("error: tokens.json path required");
    return 2;
  }
  const doc = loadTokens(file);
  const result = validateTokens(doc);
  const findings = [...result.findings];

  if (rest.includes("--check-manifest")) {
    findings.push(
      ...checkManifest(doc, manifestSurfacesFor(doc, file)),
    );
  }

  for (const f of findings) {
    const tag = f.severity.toUpperCase().padEnd(5);
    console.error(`${tag} [${f.code}] ${f.path ? f.path + " — " : ""}${f.message}`);
  }
  console.error(`\ntokenHash: ${result.tokenHash}`);
  const ok = !findings.some((f) => f.severity === "error");
  console.error(ok ? "✓ export gate PASS" : "✗ export gate BLOCKED (error 존재)");
  return ok ? 0 : 1;
}

function generate(argv: string[]): number {
  const file = argv.find((a) => !a.startsWith("--"));
  if (!file) {
    console.error("error: tokens.json path required");
    return 2;
  }
  const outDirFlag = argv.indexOf("--out-dir");
  const outDir = outDirFlag >= 0 ? argv[outDirFlag + 1] : undefined;
  if (outDirFlag >= 0 && outDir === undefined) {
    console.error("error: --out-dir requires a path");
    return 2;
  }
  const doc = loadTokens(file);
  const artifacts = buildGeneratedArtifacts(doc);
  if (outDir === undefined) {
    console.log(artifacts.styleguideHtml);
    return 0;
  }
  writeGeneratedArtifacts(outDir, artifacts);
  console.error(`wrote ${outDir}/tokens.css, ${outDir}/fonts.css, ${outDir}/tokens.ts, ${outDir}/fonts.video.ts, ${outDir}/styleguide.html, ${outDir}/DESIGN.md, ${outDir}/demo.html, ${outDir}/contract.json`);
  return 0;
}

export function buildGeneratedArtifacts(doc: TokensDocument): GeneratedArtifacts {
  return {
    doc,
    css: toCssVars(doc),
    styleguideHtml: generateStyleguide(doc),
    designMd: generateDesignMd(doc),
    demoHtml: generateDemo(doc),
    contractJson: buildContractJson(doc),
  };
}

export function writeGeneratedArtifacts(outDir: string, artifacts: GeneratedArtifacts): void {
  mkdirSync(outDir, { recursive: true });
  writeFileSync(`${outDir}/tokens.css`, `${artifacts.css}\n`);
  writeFileSync(`${outDir}/fonts.css`, withTrailingNewline(webfontImportCss(artifacts.doc)));
  writeFileSync(`${outDir}/tokens.ts`, toTokensTs(artifacts.doc));
  writeFileSync(`${outDir}/fonts.video.ts`, toFontsTs(artifacts.doc));
  writeFileSync(`${outDir}/styleguide.html`, artifacts.styleguideHtml);
  writeFileSync(`${outDir}/DESIGN.md`, artifacts.designMd);
  writeFileSync(`${outDir}/demo.html`, artifacts.demoHtml);
  writeFileSync(`${outDir}/contract.json`, artifacts.contractJson);
}

function generatedManifestSurfaces(doc: TokensDocument): Surfaces {
  return {
    styleguideHtml: generateStyleguide(doc),
    designMd: generateDesignMd(doc),
    demoHtml: generateDemo(doc),
    contractJson: buildContractJson(doc),
  };
}

function manifestSurfacesFor(doc: TokensDocument, tokensPath: string): Surfaces {
  const dir = dirname(tokensPath);
  const paths = {
    styleguideHtml: `${dir}/styleguide.html`,
    designMd: `${dir}/DESIGN.md`,
    demoHtml: `${dir}/demo.html`,
    contractJson: `${dir}/contract.json`,
  } as const;
  const hasGeneratedSurface = Object.values(paths).some((path) => existsSync(path));
  if (!hasGeneratedSurface) return generatedManifestSurfaces(doc);
  return {
    styleguideHtml: readIfExists(paths.styleguideHtml),
    designMd: readIfExists(paths.designMd),
    demoHtml: readIfExists(paths.demoHtml),
    contractJson: readIfExists(paths.contractJson),
  };
}

function readIfExists(path: string): string {
  return existsSync(path) ? readFileSync(path, "utf8") : "";
}

function flagValue(argv: string[], flag: string): string | undefined {
  const i = argv.indexOf(flag);
  return i >= 0 ? argv[i + 1] : undefined;
}

function build(argv: string[]): number {
  const file = argv.find((a) => !a.startsWith("--") && !isFlagValue(argv, a));
  if (!file) {
    console.error("error: brand.json path required");
    return 2;
  }
  const recipesDir = flagValue(argv, "--recipes") ?? defaultRecipesDir();
  const outFile = flagValue(argv, "--out");
  const userConfirmed = argv.includes("--confirm");

  const brand = JSON.parse(readFileSync(file, "utf8")) as BrandJson;
  const fieldErrors = validateBrand(brand);
  for (const e of fieldErrors) console.error(`BRAND [${e.path}] ${e.message}`);

  const recipes = loadRecipes(recipesDir);
  let selection: ReturnType<typeof selectRecipe>;
  try {
    selection = selectRecipe(brand, recipes);
  } catch (error) {
    if (error instanceof RecipeSelectionError) {
      console.error(`CONFLICT [${error.conflict.code}] ${error.conflict.message}`);
      return 1;
    }
    throw error;
  }
  console.error(formatRecipeCandidateTable(selection));
  for (const d of selection.distances) console.error(`  tone_distance ${d.key}: ${d.distance.toFixed(3)}`);
  for (const c of selection.conflicts) console.error(`CONFLICT [${c.code}] ${c.message}`);

  const gate = canGenerate({ brand, selection, userConfirmed });
  if (!gate.ok) {
    console.error("✗ export gate BLOCKED:");
    for (const r of gate.reasons) console.error(`  - ${r}`);
    if (!userConfirmed && gate.reasons.length === 1) {
      console.error("  (pass --confirm once the above is reviewed)");
    }
    return 1;
  }

  const doc = buildTokens(brand, selection.recipe!);
  if (doc.meta.style) {
    console.error(`Style ${doc.meta.style}: applied radius and type bounds to ${doc.meta.recipe}` +
      (needsStylePalette(getStyle(doc.meta.style), selection.recipe!) ? " and replaced the palette" : ""));
  }
  const validation = validateTokens(doc);
  const errs = validation.findings.filter((f) => f.severity === "error");
  for (const f of validation.findings) {
    console.error(`${f.severity.toUpperCase().padEnd(5)} [${f.code}] ${f.path ? f.path + " — " : ""}${f.message}`);
  }
  if (errs.length > 0) {
    console.error("✗ built tokens.json failed validation");
    return 1;
  }
  console.error(`tokenHash: ${validation.tokenHash}`);

  const advisory = formatHeroAdvisory(doc);
  if (advisory !== null) console.error(advisory);

  const json = JSON.stringify(doc, null, 2) + "\n";
  if (outFile === undefined) {
    console.log(json);
  } else {
    mkdirSync(dirOf(outFile), { recursive: true });
    writeFileSync(outFile, json);
    console.error(`✓ wrote ${outFile}`);
  }
  return 0;
}

function isFlagValue(argv: string[], token: string): boolean {
  const i = argv.indexOf(token);
  return i > 0 && (argv[i - 1] === "--recipes" || argv[i - 1] === "--out");
}

function dirOf(p: string): string {
  const idx = p.lastIndexOf("/");
  return idx <= 0 ? "." : p.slice(0, idx);
}

function withTrailingNewline(value: string): string {
  return value === "" ? "" : `${value}\n`;
}

function isDirectRun(): boolean {
  const entry = process.argv[1];
  return entry !== undefined && realpathSync(fileURLToPath(import.meta.url)) === realpathSync(resolve(entry));
}

if (isDirectRun()) process.exit(main(process.argv.slice(2)));
