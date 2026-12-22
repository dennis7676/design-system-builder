import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { leadingFamily } from "../src/index.js";

const read = (name: string): string => readFileSync(`references/industry/${name}`, "utf8");

describe("G-IN1: imported industry tables", () => {
  it("ships the upstream copyright notice inside the published folder", () => {
    const license = read("LICENSE");
    expect(license).toContain("MIT License");
    expect(license).toContain("Copyright (c) 2024 Next Level Builder");
    expect(license).toContain("The above copyright notice and this permission notice shall be included");
    const published = (JSON.parse(readFileSync("package.json", "utf8")) as { files: string[] }).files;
    expect(published).toContain("references");
  });

  it("recommends no family with unconfirmed terms", () => {
    expect(read("typography.csv")).not.toMatch(/Satoshi|General Sans|Clash Display|Fontshare/);
  });

  it.each([["20", ["DM Sans"]], ["39", ["Outfit", "Rubik"]]] as const)("row %s loads the families it names", (no, families) => {
    const row = read("typography.csv").split(/\r?\n/).find((line) => line.startsWith(`${no},`))!;
    const loaded = [...row.split("@import url('")[1]!.split("')")[0]!.matchAll(/family=([^:&]+)/g)].map((m) => m[1]!.replaceAll("+", " "));
    expect(loaded).toEqual(families);
    expect([...new Set(row.split('",')[1]!.split(",").slice(0, 2))]).toEqual(families);
    expect(families.filter((name) => leadingFamily(name) === "unknown")).toEqual([]);
  });
});
