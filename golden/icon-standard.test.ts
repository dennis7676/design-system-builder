import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildContract, generateDesignMd, iconStandard, toCssVars } from "../src/index.js";
import type { TokensDocument } from "../src/tokens-schema.js";

const SAMPLE = JSON.parse(readFileSync("golden/sample.tokens.json", "utf8")) as TokensDocument;
const styled = (style: string): TokensDocument => ({ ...SAMPLE, meta: { ...SAMPLE.meta, style } }) as TokensDocument;

describe("G-IC1: icon standard", () => {
  it("publishes the same standard in contract.json and DESIGN.md", () => {
    const standard = iconStandard(SAMPLE);
    expect(buildContract(SAMPLE).icons).toEqual(standard);
    const markdown = generateDesignMd(SAMPLE);
    expect(markdown).toContain("## 12. Icons");
    for (const text of [standard.license, ...standard.rules]) expect(markdown).toContain(text);
    expect(standard.sizes.map((size) => size.px)).toEqual([16, 20, 24]);
  });

  it.each([
    ["neo-brutal", 2], ["hairline-brutal", 1.5], ["hairline", 1.5], ["swiss", 1.5], ["bento", 1.5],
  ])("follows the panel border of %s", (style, strokePx) => {
    const standard = iconStandard(styled(style));
    expect(standard.strokePx).toBe(strokePx);
    expect(standard.rules.join(" ")).toContain(`strokeWidth={${strokePx}}`);
  });

  it("names a color variable that the CSS adapter emits", () => {
    expect(toCssVars(SAMPLE)).toContain("--component-featureGrid-iconForeground:");
  });
});
