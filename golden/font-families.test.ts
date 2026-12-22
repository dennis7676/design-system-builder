import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  CSS_URL_FONT_SOURCES, FONT_FACE_SOURCES, FONT_FAMILY_CATALOG, GOOGLE_FONT_FAMILIES, SYSTEM_FONT_FAMILIES,
  evaluateStyle, fontFamilyKey, getStyle, leadingFamily, type StyleSnapshot,
} from "../src/index.js";

const entries = Object.entries(FONT_FAMILY_CATALOG).flatMap(([license, group]) =>
  Object.entries(group).flatMap(([generic, names]) => names.map(name => ({ license, generic, name }))));

const snapshot = (title: string, body: string): StyleSnapshot => ({
  viewport: { width: 1280, height: 800 }, lang: "ko",
  elements: [["title", title], ["body", body]].map(([role, fontFamily]) => ({
    role: role!, rect: { left: 0, top: 0, width: 100, height: 20 },
    computedStyle: { fontFamily } as StyleSnapshot["elements"][number]["computedStyle"],
    textMeta: { charCount: 4, hasBoxDrawing: false },
  })),
});
const sansCheck = (title: string, body = title) =>
  evaluateStyle(snapshot(title, body), { checks: getStyle("swiss").checks.filter(c => c.id === "sans") }).results[0]!.status;

describe("G-FF1: font catalog", () => {
  it("allows only open licenses and platform faces", () => {
    expect(Object.keys(FONT_FAMILY_CATALOG).sort()).toEqual(["Apache-2.0", "OFL-1.1", "UFL-1.0", "platform"]);
  });

  it("lists each family once and classifies it as declared", () => {
    expect(new Set(entries.map(e => fontFamilyKey(e.name))).size).toBe(entries.length);
    expect(entries.filter(e => leadingFamily(`"${e.name}", serif`) !== e.generic)).toEqual([]);
  });

  it("classifies every family this package loads or names", () => {
    const named = [...GOOGLE_FONT_FAMILIES, ...Object.keys(CSS_URL_FONT_SOURCES), ...Object.keys(FONT_FACE_SOURCES), ...SYSTEM_FONT_FAMILIES];
    expect(named.filter(name => leadingFamily(name) === "unknown")).toEqual([]);
  });

  it("classifies the Korean assets listed in the typography guide", () => {
    const guide = readFileSync("docs/locale-typography-ko.md", "utf8").split("## 2.")[0]!;
    const rows = [...guide.matchAll(/^\| \**([A-Za-z][A-Za-z ]+?)\** \| (?:SIL )?OFL/gm)].map(m => m[1]!);
    expect(rows.length).toBeGreaterThanOrEqual(10);
    expect(rows.filter(name => leadingFamily(name) === "unknown")).toEqual([]);
  });
});

describe("G-FF2: published face names", () => {
  it.each([
    ["__Inter_d65c78, __Inter_Fallback_d65c78", "sans-serif"],
    ["__Noto_Serif_KR_0a1b2c", "serif"],
    ["__Geist_Mono_abc123, monospace", "monospace"],
    ["__pretendardVariable_abc123", "sans-serif"],
    ['"Montserrat Variable", sans-serif', "sans-serif"],
    ["NanumGothic", "sans-serif"],
    ["NanumMyeongjo", "serif"],
    ["SUIT Variable", "sans-serif"],
    ["__myBrandFont_abc123, sans-serif", "unknown"],
    ["Satoshi, sans-serif", "unknown"],
    ["Kalam, cursive", "unknown"],
  ])("%s is %s", (stack, generic) => {
    expect(leadingFamily(stack)).toBe(generic);
  });

  it("compares one family across hashed, variable and static names", () => {
    expect(sansCheck("__Inter_d65c78", "__Inter_0a1b2c")).toBe("pass");
    expect(sansCheck("Pretendard Variable", "Pretendard")).toBe("pass");
    expect(sansCheck("SUIT")).toBe("pass");
    expect(sansCheck("SUIT", "Pretendard")).toBe("fail");
    expect(sansCheck("__myBrandFont_abc123")).toBe("fail");
  });
});
