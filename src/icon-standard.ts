import { getStyle } from "./style-packs.js";
import type { TokensDocument } from "./tokens-schema.js";

export interface IconStandard {
  readonly set: string;
  readonly source: string;
  readonly license: string;
  readonly sizes: ReadonlyArray<{ readonly name: string; readonly px: number; readonly use: string }>;
  /** Line width as seen on screen, whatever the icon size. */
  readonly strokePx: number;
  readonly rules: readonly string[];
}

const SIZES = [
  { name: "sm", px: 16, use: "Beside caption or body text." },
  { name: "md", px: 20, use: "In buttons, inputs and navigation." },
  { name: "lg", px: 24, use: "Beside headings, or alone." },
] as const;

/**
 * Icon guidance for a document. Icons are named here, never bundled. The sizes
 * and strokes are conventions of this repository. Icons follow the panel
 * borders: a style that draws them at 2px or more gets the heavier stroke.
 */
export function iconStandard(doc: TokensDocument): IconStandard {
  const heavy = doc.meta.style !== undefined && getStyle(doc.meta.style).tokenConstraints.borderPx.default >= 2;
  const strokePx = heavy ? 2 : 1.5;
  return {
    set: "Lucide",
    source: "https://lucide.dev",
    license: "ISC. Icons derived from Feather are MIT. Keep both notices when you copy SVG files.",
    sizes: SIZES.map((size) => ({ ...size })),
    strokePx,
    rules: [
      "Use one icon set per product. If the product already has another set, keep it and apply these sizes and this stroke.",
      `Keep the stroke at ${strokePx}px at every size. In lucide-react set strokeWidth={${strokePx}} with nonScalingStroke, or with absoluteStrokeWidth in versions that lack it.`,
      "Let icons inherit the text color through currentColor. For accent icons use --component-featureGrid-iconForeground on its paired background.",
      "Put the accessible name on the button, not on the icon. Hide decorative icons from assistive technology.",
      "Give icon-only buttons a target of at least 24 by 24 CSS px (WCAG 2.2 SC 2.5.8), and 44 by 44 on touch screens.",
      "Lucide has no brand logos. Use the official file from each brand under its own guidelines.",
    ],
  };
}
