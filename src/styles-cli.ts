import { Ajv } from "ajv";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { packageRootDir } from "./package-paths.js";
import { getStyle, listStyles } from "./style-packs.js";
import { evaluateStyle, type StyleSnapshot } from "./style-checks.js";

const read = (path: string): unknown => JSON.parse(readFileSync(path, "utf8"));

export function stylesCommand([command, ...args]: string[]): number {
  try {
    if (command === "list" && !args.length) {
      console.log(listStyles().map(p => [p.id, p.name_ko, p.summary].join("\t")).join("\n"));
      return 0;
    }
    if (command === "show" && args.length === 1) {
      console.log(JSON.stringify(getStyle(args[0]!), null, 2));
      return 0;
    }
    if (command !== "check") throw new Error("Usage: styles list | show <id> | check --pack <id> --snapshot <file>");
    const { values: { pack, snapshot, waivers, mode = "strict" } } = parseArgs({
      args, options: { pack: { type: "string" }, snapshot: { type: "string" }, waivers: { type: "string" }, mode: { type: "string" } },
    });
    if (!pack || !snapshot || (mode !== "strict" && mode !== "advisory")) {
      throw new Error("Expected --pack <id> --snapshot <file> [--waivers <file>] [--mode strict|advisory]");
    }
    const style = getStyle(pack);
    const ajv = new Ajv();
    const schema = read(join(packageRootDir(), "references/styles/snapshot.schema.json")) as object;
    const input = read(snapshot);
    if (!ajv.validate<StyleSnapshot>(schema, input)) throw new Error(ajv.errorsText());
    const notes = waivers === undefined ? {} : read(waivers);
    if (!ajv.validate<Record<string, string>>({ type: "object", additionalProperties: { type: "string" } }, notes)) {
      throw new Error("Waivers must map check ids to intent strings.");
    }
    const report = evaluateStyle(input, style, { waivers: notes, mode });
    console.log(JSON.stringify(report, null, 2));
    return report.blocking ? 1 : 0;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 2;
  }
}
