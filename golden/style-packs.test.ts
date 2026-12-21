import { Ajv } from "ajv";
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { describe, expect, it, vi } from "vitest";
import {
  buildTokens, buildContract, canGenerate, captureStyleSnapshot, checkManifest, evaluateStyle, flatten, getStyle, listStyles,
  loadRecipes, selectRecipe, validateBrand, validateTokens, type BrandJson, type StyleElement, type StyleSnapshot,
} from "../src/index.js";
import { buildGeneratedArtifacts } from "../src/cli.js";

const packs = listStyles();
const recipes = loadRecipes("references/recipes");
const schema = (name: string) => JSON.parse(readFileSync(`references/styles/${name}.json`, "utf8"));
const validatePack = new Ajv().compile(schema("schema"));
const snapshotSchema = schema("snapshot.schema");
const validateSnapshot = new Ajv().compile(snapshotSchema);
const convention = ["hairline", "blueprint", "hairline-brutal"];

function brand(style: string, recipe = "minimal-tech"): BrandJson {
  return {
    style, schemaVersion: "2026-06-30",
    product: { name: "Forma", medium: "web", locales: ["ko"] },
    branding: { recipe_override: recipe, tone_vector: recipes[0]!.toneAnchor },
  };
}

describe("style selection and publication", () => {
  it("publishes exactly the nine named packs", () => {
    expect(packs.map(p => p.id).sort()).toEqual(["bauhaus", "bento", "blueprint", "editorial",
      "hairline", "hairline-brutal", "neo-brutal", "swiss", "terminal"]);
  });
  for (const pack of packs) {
    it(`${pack.id} satisfies schema, evidence and snapshot references`, () => {
      expect(validatePack(pack), JSON.stringify(validatePack.errors)).toBe(true);
      if (convention.includes(pack.id)) {
        expect(pack.evidence).toBe("convention");
        expect(pack.sources.some(s => s.kind === "repo" || s.kind === "url")).toBe(true);
      } else expect(pack.sources.some(s => s.kind === "url" && s.ref.startsWith("https://"))).toBe(true);
      for (const s of pack.sources) if (s.kind === "repo") expect(existsSync(s.ref)).toBe(true);
      expect(pack.checks.length).toBeGreaterThanOrEqual(3);
      expect(new Set(pack.checks.map(c => c.id)).size).toBe(pack.checks.length);
      for (const c of pack.checks) {
        const [section, field] = c.metric.split(".");
        expect(snapshotSchema.properties.elements.items.properties[section!].properties[field!]).toBeDefined();
        const p = pack.principles.find(p => p.id === c.principle);
        expect(p).toBeDefined();
        expect(p?.evidence).not.toBe("hypothesis");
      }
    });
    for (const recipe of recipes) {
      it(`${pack.id} on ${recipe.key} validates all generated surfaces`, () => {
        const input = { ...brand(pack.id, recipe.key), ...(pack.palette ? { acceptStylePalette: pack.id } : {}) };
        const selection = selectRecipe(input, recipes);
        expect(selection.conflicts).toEqual([]);
        const doc = buildTokens(input, selection.recipe!);
        expect(doc.meta.skeleton).toBe(pack.layout.skeletons[0]);
        expect(validateTokens(doc).findings.filter(f => f.severity === "error" || f.code === "orphan-token")).toEqual([]);
        expect(doc.meta.typeScale.anchors.heading / doc.meta.typeScale.anchors.body).toBeLessThanOrEqual(2);
        const leaves = flatten(doc.semantic, "semantic");
        for (const [path, leaf] of leaves) {
          if (path.startsWith("semantic.style.")) expect(leaf.$class).toBe("target-only:web");
        }
        const surfaces = buildGeneratedArtifacts(doc);
        expect(checkManifest(doc, surfaces)).toEqual([]);
        const contract = JSON.parse(surfaces.contractJson);
        expect(contract.style).toEqual(pack);
        expect(contract.gates.map((g: {code: string}) => g.code)).toContain("style-token-constraint");
        expect(surfaces.css).toContain("--semantic-style-border:");
        for (const html of [surfaces.demoHtml, surfaces.styleguideHtml]) {
          expect(html).toContain(`data-style="${pack.id}"`);
          expect(html).toContain("var(--semantic-style-actionBorder)");
          expect(html).toContain('data-style-role="title"');
          expect(html).toContain(`body[data-style="${pack.id}"]`);
        }
        expect(surfaces.designMd).toContain("## 11. Style Grammar");
      });
    }
  }

  it("keeps the Swiss baseline hypothesis out of enforcement", () => {
    const swiss = getStyle("swiss");
    expect(swiss.principles.slice(0, 7).map(p => p.id)).toEqual(["S1","S2","S3","S4","S5","S6","S7"]);
    expect(swiss.principles[6]?.evidence).toBe("hypothesis");
    expect(JSON.stringify(swiss.tokenConstraints)).not.toContain("baseline");
  });

  it.each([
    { style: ["swiss","neo-brutal"], code: "style-composition-forbidden" },
    { style: "swiss+neo-brutal", code: "style-composition-forbidden" },
    { style: "../unknown", code: "style-unknown" },
    { style: "bauhaus", code: "style-palette-conflict" },
  ])("blocks $style at export with $code", ({style, code}) => {
    const input = brand(style as string, "retro");
    expect(validateBrand(input)).toEqual([]);
    const selection = selectRecipe(input, recipes);
    expect(selection.conflicts.map(c => c.code)).toContain(code);
    expect(canGenerate({brand: input, selection, userConfirmed: true}).ok).toBe(false);
    expect(() => buildTokens(input, selection.recipe!)).toThrow(expect.objectContaining({ code }));
  });

  it("requires acceptance of the specific replacement palette and blocks accent overrides", () => {
    const input = { ...brand("bauhaus", "retro"), acceptStylePalette: "bauhaus" };
    const selection = selectRecipe(input, recipes);
    expect(canGenerate({brand: input, selection, userConfirmed: true}).ok).toBe(true);
    const doc = buildTokens(input, selection.recipe!);
    expect(flatten(doc.primitive).get("color.brand.600")?.$value).toBe(getStyle("bauhaus").palette!.blue);
    for (const change of [{acceptStylePalette:"other"}, {overrides:{"visual.accent":120}}]) {
      expect(selectRecipe({...input,...change},recipes).conflicts.map(c=>c.code)).toContain("style-palette-conflict");
    }
  });

  it("leaves three scalar slots available and catches out-of-range radius overrides", () => {
    const input: BrandJson = { ...brand("hairline"), overrides: {
      "motion.speed": "calmer", "motion.easing": "standard", "visual.radius": "tighter",
    }};
    const selection = selectRecipe(input, recipes);
    expect(canGenerate({brand:input, selection, userConfirmed:true}).ok).toBe(true);
    expect(validateTokens(buildTokens(input, selection.recipe!)).ok).toBe(true);
    const bad = buildTokens({...input,overrides:{"visual.radius":"looser"}},selection.recipe!);
    expect(validateTokens(bad).findings.map(f=>f.code)).toContain("style-token-constraint");
  });

  it("checks the effective type aliases and active font stack", () => {
    const input = brand("terminal");
    const doc = buildTokens(input, selectRecipe(input, recipes).recipe!);
    flatten(doc.semantic).get("typography.h1.size")!.$value = "{primitive.font.size.display}";
    flatten(doc.primitive).get("font.family.mono")!.$value = ["Arial", "sans-serif"];
    const errors = validateTokens(doc).findings.filter(f => f.code === "style-token-constraint");
    expect(errors.map(e => e.path)).toEqual(expect.arrayContaining(["semantic.typography.h1.size", "primitive.font.family.mono"]));
  });

  it("rejects stale style sections and corrupted web-only dimensions", () => {
    const input = brand("swiss");
    const doc = buildTokens(input, selectRecipe(input,recipes).recipe!);
    const surfaces = buildGeneratedArtifacts(doc);
    const contract = buildContract(doc);
    const incomplete = checkManifest(doc, {
      demoHtml: surfaces.demoHtml.replace("data-style=", "data-old="),
      styleguideHtml: surfaces.styleguideHtml.replace("data-style=", "data-old="),
      contractJson: JSON.stringify({...contract,style:{...contract.style,checks:[]}}),
      designMd: surfaces.designMd.replace("## 11. Style Grammar", ""),
    });
    expect(incomplete.filter(f=>f.code==="surface-incomplete")).toHaveLength(4);
    flatten(doc.semantic).get("style.blur")!.$value = { value: 9, unit: "px-base" };
    expect(validateTokens(doc).findings.map(f=>f.code)).toContain("style-token-constraint");
  });
});

function fixture(id: string): StyleSnapshot {
  const elements = ["panel", "title", "body", "primary", "label", "tile", "tile", "nav"].map((role,i): StyleElement => ({
    role,
    rect: { left: 20, top: i * 40, width: role === "panel" ? 520 : i === 6 ? 200 : 400, height: 80 },
    computedStyle: {
      fontFamily: id === "terminal" || role === "label" ? "mono, monospace" : id === "editorial" ? "Georgia, serif" : "Inter, sans-serif",
      fontSize: role === "title" ? 48 : 16, textAlign: "left", wordBreak: "keep-all",
      paddingTop: 24, paddingRight: 24, paddingBottom: 24, paddingLeft: 24,
      borderWidthMin: role === "primary" || id === "neo-brutal" ? 3 : 1,
      borderWidthMax: role === "primary" || id === "neo-brutal" ? 3 : 1,
      borderRadiusMax: role === "tile" ? 12 : 0, gridColumns: 12, fontVariantNumeric: "tabular-nums",
      padding: 24, display: "grid", borderRadius: role === "tile" ? 12 : 0,
      borderWidth: role === "primary" || id === "neo-brutal" ? 3 : 1,
      shadowBlur: 0, shadowOffset: (role === "primary" && id.includes("brutal")) || (role === "panel" && id === "neo-brutal") ? 4 : 0,
      boxShadow: role === "primary" && id.includes("brutal") ? "4px 4px 0px black" : "none",
      backgroundImage: id === "blueprint" ? "linear-gradient(white, blue)" : "none",
    },
    textMeta: { charCount: 12, hasBoxDrawing: role === "label" },
  }));
  return { viewport: { width: 1280, height: 900 }, lang: "ko-KR", elements };
}

describe("style measurements", () => {
  for (const pack of packs) for (const check of pack.checks) {
    const result = (snapshot: StyleSnapshot) => evaluateStyle(snapshot, pack).results.find(r=>r.id===check.id)!;
    it(`${pack.id}/${check.id} passes its positive fixture`, () => {
      const snapshot = fixture(pack.id);
      expect(validateSnapshot(snapshot)).toBe(true);
      expect(result(snapshot).status).toBe("pass");
    });
    it(`${pack.id}/${check.id} reports its negative fixture`, () => {
      const snapshot = fixture(pack.id);
      const e = snapshot.elements.find(e=>e.role===check.roles[0])!;
      const css = e.computedStyle;
      switch (check.metric) {
        case "rect.left": e.rect.left += 8; break;
        case "rect.width": e.rect.width = check.op === "areaRatio" ? 200 : 900; break;
        case "computedStyle.paddingTop": css.paddingBottom = 0; break;
        case "computedStyle.gridColumns": css.gridColumns = 1; break;
        case "computedStyle.fontVariantNumeric": css.fontVariantNumeric = "normal"; break;
        case "computedStyle.textAlign": css.textAlign = "center"; break;
        case "computedStyle.fontSize": css.fontSize = 16; break;
        case "computedStyle.wordBreak": css.wordBreak = "normal"; break;
        case "computedStyle.borderWidthMin": css.borderWidthMax = 6; break;
        case "computedStyle.borderRadiusMax": css.borderRadiusMax = 64; break;
        case "computedStyle.shadowBlur": css.shadowBlur = 8; break;
        case "computedStyle.shadowOffset": css.shadowOffset = 0; break;
        case "computedStyle.boxShadow": css.boxShadow = "0 0 6px black"; break;
        case "computedStyle.fontFamily": css.fontFamily = check.op === "family" && Array.isArray(check.threshold) && check.threshold.includes("sans-serif") ? "serif" : "sans-serif"; break;
        case "computedStyle.backgroundImage": css.backgroundImage = pack.id === "blueprint" ? "none" : "linear-gradient(red, blue)"; break;
        case "textMeta.hasBoxDrawing": e.textMeta.hasBoxDrawing = false; break;
        default: throw Error(check.metric);
      }
      expect(validateSnapshot(snapshot)).toBe(true);
      expect(result(snapshot).status).toBe("fail");
      expect(result(snapshot).observed.length).toBeGreaterThan(0);
    });
  }
  it("skips English wrapping, isolates independent left edges and preserves intent", () => {
    const pack = getStyle("swiss");
    const s = fixture(pack.id);
    s.lang = "en-US";
    s.elements.push(...s.elements.map(e=>({...e,group:"second",rect:{...e.rect,left:520}})));
    expect(evaluateStyle(s,pack).results.find(r=>r.id==="ko-wrap")?.status).toBe("not_applicable");
    expect(evaluateStyle(s,pack).blocking).toBe(false);
    s.elements[1]!.rect.left += 10;
    expect(evaluateStyle(s,pack,{waivers:{"left-edge":" "}}).blocking).toBe(true);
    const waived = evaluateStyle(s,pack,{waivers:{"left-edge":"Optical trim"}});
    expect(waived.results.find(r=>r.id==="left-edge")).toMatchObject({status:"waived",intent:"Optical trim",observed:[10,0]});
    expect(waived.blocking).toBe(false);
  });
});

it("runs styles list, show and check with strict, advisory, waived and inapplicable outcomes", () => {
  const dir = mkdtempSync(join(tmpdir(), "style-cli-"));
  const cli = (...args: string[]) => spawnSync(process.execPath, ["--import","tsx","src/cli.ts","styles",...args], {encoding:"utf8"});
  const file = join(dir, "snapshot.json");
  const notes = join(dir, "waivers.json");
  const args = ["check","--pack","swiss","--snapshot",file];
  try {
    expect(cli("list").stdout.trim().split("\n")).toHaveLength(9);
    expect(JSON.parse(cli("show","swiss").stdout)).toEqual(getStyle("swiss"));
    const input = fixture("swiss");
    writeFileSync(file,JSON.stringify(input));
    expect(cli(...args).status).toBe(0);
    input.elements[1]!.rect.left += 10;
    writeFileSync(file,JSON.stringify(input));
    expect(cli(...args,"--mode","strict").status).toBe(1);
    const advisory = cli(...args,"--mode","advisory");
    expect(advisory.status).toBe(0);
    expect(JSON.parse(advisory.stdout).results).toContainEqual(expect.objectContaining({status:"fail"}));
    writeFileSync(notes,JSON.stringify({"left-edge":"Optical trim"}));
    expect(cli(...args,"--waivers",notes).status).toBe(0);
    writeFileSync(file,JSON.stringify({...input,elements:[]}));
    expect(cli(...args).status).toBe(1);
    expect(cli(...args,"--mode","advisory").status).toBe(0);
    writeFileSync(file,"{}");
    expect(cli(...args).status).toBe(2);
  } finally { rmSync(dir,{recursive:true,force:true}); }
}, 30000);

describe("style regressions", () => {
  it.each(["minimal-tech", "enterprise", "pro-emotive"])("keeps compatible %s colors with or without consent", recipe => {
    const input = brand("bauhaus", recipe);
    const selection = selectRecipe(input, recipes);
    expect(selection.conflicts).toEqual([]);
    const chosen = selection.recipe!;
    const colors = structuredClone((chosen.base!.primitive as Record<string, unknown>).color);
    for (const b of [input, { ...input, acceptStylePalette: "bauhaus" }]) {
      const doc = buildTokens(b, chosen);
      expect(doc.primitive.color).toEqual(colors);
      expect(validateTokens(doc).ok).toBe(true);
    }
  });

  it("uses pack defaults and still flags truly unused primitives", () => {
    for (const pack of packs) {
      const input = brand(pack.id);
      const doc = buildTokens(input, selectRecipe(input, recipes).recipe!);
      const c = pack.tokenConstraints;
      for (const v of Object.values(c)) if (typeof v === "object") {
        expect(v.default).toBeGreaterThanOrEqual(v.min);
        expect(v.default).toBeLessThanOrEqual(v.max);
      }
      const leaves = flatten(doc.semantic);
      for (const [key, range] of Object.entries({ border: c.borderPx, actionBorder: c.actionBorderPx,
        offset: c.shadowOffsetPx, blur: c.shadowBlurPx })) {
        expect(leaves.get("style." + key)?.$value).toMatchObject({ value: range.default });
      }
      if (pack.id === "terminal") expect(leaves.get("typography.display.family")?.$value).toBe("{primitive.font.family.mono}");
      doc.primitive.unused = structuredClone(flatten(doc.primitive).get("radius.sm")!);
      expect(validateTokens(doc).findings).toContainEqual(expect.objectContaining({code:"orphan-token", path:"primitive.unused"}));
    }
  });

  it("detects the old 39px Swiss mobile title over 16px body and a single column at 1280px", () => {
    const s = fixture("swiss");
    s.viewport.width = 390;
    s.elements[1]!.computedStyle.fontSize = 39;
    s.elements[0]!.computedStyle.gridColumns = 1;
    const results = () => evaluateStyle(s, getStyle("swiss")).results;
    expect(results()).toContainEqual(expect.objectContaining({ id: "hierarchy", status: "fail" }));
    expect(results()).toContainEqual(expect.objectContaining({ id: "modules", status: "pass" }));
    s.viewport.width = 1280;
    expect(results()).toContainEqual(expect.objectContaining({ id: "modules", status: "fail" }));
  });

  it.each(["title", "primary"])("rejects a proportional %s followed by a mono fallback", role => {
    const s = fixture("terminal");
    s.elements.find(e => e.role === role)!.computedStyle.fontFamily = '"Inter", "JetBrains Mono", monospace';
    expect(evaluateStyle(s, getStyle("terminal")).results).toContainEqual(expect.objectContaining({id:"mono", status:"fail"}));
  });

  it("rejects the old allowed 2px action stroke, 3px shadow and missing panel shadow", () => {
    const s = fixture("neo-brutal");
    const button = s.elements[3]!.computedStyle;
    button.borderWidth = button.borderWidthMin = button.borderWidthMax = 2;
    button.shadowOffset = 3;
    const failures = () => evaluateStyle(s, getStyle("neo-brutal")).results.filter(r => r.status === "fail").map(r => r.id);
    expect(failures()).toEqual(["action-stroke","offset"]);
    button.borderWidth = button.borderWidthMin = button.borderWidthMax = 3;
    button.shadowOffset = 4;
    s.elements[0]!.computedStyle.shadowOffset = 0;
    expect(failures()).toEqual(["offset"]);
  });

  it("rejects incomplete first-revision measurements even where the measured values alone fit", () => {
    const mono = fixture("terminal");
    mono.elements = mono.elements.filter(e => e.role !== "nav");
    const result = evaluateStyle(mono, getStyle("terminal")).results.find(r => r.id === "mono")!;
    expect(result.status).toBe("fail");
    expect(result.observed).toContain("missing role nav");
    const neo = fixture("neo-brutal");
    const button = neo.elements[3]!.computedStyle;
    Reflect.deleteProperty(button, "borderWidthMin");
    Reflect.deleteProperty(button, "borderWidthMax");
    neo.elements[0]!.computedStyle.shadowOffset = 0;
    const failed = evaluateStyle(neo, getStyle("neo-brutal")).results.filter(r => r.status === "fail");
    expect(failed.map(r=>r.id)).toEqual(["action-stroke", "offset"]);
  });

  it("requires a single Swiss sans stack for heading and body", () => {
    const s = fixture("swiss");
    s.elements[1]!.computedStyle.fontFamily = "Arial, sans-serif";
    expect(evaluateStyle(s, getStyle("swiss")).results).toContainEqual(expect.objectContaining({id:"sans", status:"fail"}));
  });

  it("blocks zero coverage after a language exclusion", () => {
    const pack = { checks: getStyle("swiss").checks.filter(c => c.langPrefix) };
    expect(evaluateStyle({...fixture("swiss"), lang:"en"}, pack)).toMatchObject({ applied: 0, blocking: true });
  });

  it("captures all four sides and prioritizes annotations over selectorMap and defaults", () => {
    const element = (selector: string, role?: string) => ({
      matches: (s: string) => s.split(", ").includes(selector),
      closest: () => null, getAttribute: () => role, textContent: "12",
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 200, height: 32 }),
    });
    const nodes = [element("h2"), element("p"), element("section"), element(".buy"), element(".buy", "label")];
    vi.stubGlobal("document", { documentElement: {lang:"en"}, querySelector: () => null,
      querySelectorAll: (s: string) => nodes.filter(el => s.includes(".buy") || !el.matches(".buy")) });
    vi.stubGlobal("innerWidth", 1280);
    vi.stubGlobal("innerHeight", 900);
    vi.stubGlobal("getComputedStyle", () => ({
      textAlign: "start", wordBreak: "normal", boxShadow: "none", backgroundImage: "none",
      display: "grid", gridTemplateColumns: "100px 100px", fontFamily: "Inter", fontSize: "16px", fontVariantNumeric: "normal",
      borderTopWidth: "1px", borderRightWidth: "4px", borderBottomWidth: "2px", borderLeftWidth: "3px",
      borderTopLeftRadius: "0px", borderTopRightRadius: "0px", borderBottomRightRadius: "2px 7px", borderBottomLeftRadius: "0px",
      paddingTop: "1px", paddingRight: "2px", paddingBottom: "3px", paddingLeft: "4px",
    }));
    try {
      expect(captureStyleSnapshot().elements.map(e=>e.role)).toEqual(["title","body","panel"]);
      const s = captureStyleSnapshot({selectorMap:{primary:".buy"}});
      expect(validateSnapshot(s)).toBe(true);
      expect(s.elements.map(e=>e.role)).toEqual(["title","body","panel","primary","label"]);
      expect(s.elements[2]!.computedStyle).toMatchObject({
        borderWidthMin: 1, borderWidthMax: 4, borderRadiusMax: 7, gridColumns: 2,
        paddingTop: 1, paddingRight: 2, paddingBottom: 3, paddingLeft: 4,
      });
    } finally { vi.unstubAllGlobals(); }
  });
});
