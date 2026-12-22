# Style packs

## How a pack fits the existing vocabulary

| Existing control | Owns | What a pack adds |
| --- | --- | --- |
| Recipe and skeleton | Brand colors, type stacks, tone and default structure | The first entry in `layout.skeletons` selects the styled structure independently of the recipe. |
| `spec-sheet` (minimal-tech, blueprint) | Indexed lead, specification table | Swiss uses 12 tracks. Blueprint adds rulers. Terminal uses character cells. Hairline and Hairline Brutal share thin rules. |
| `editorial` (luxury) | Two-column spread | Editorial enlarges serif display type and keeps a narrow reading measure. |
| `poster` (retro) | Ticket rows and a headline | Neo Brutal outlines panels and actions. Bauhaus places primary shapes in grid cells. |
| `mosaic` (creative-multiscale) | Tile placement and breakpoints | Bento places the action next to the lead tile and unifies padding and corners. |
| `briefing`, `story`, `collage`, `journal`, legacy `standard` | Other unstyled structures | Their recipes also work with all nine packs. Omit style to retain the original structure. |
| `expression` | Safe, balanced or bold composition within each skeleton | The pack sets limits on type and geometry across tiers. |
| `overrides` | At most three scalar changes to radius, accent, motion speed or easing | Style is a separate selection. Explicit conflicting overrides block export. |
| `edges` | Glass backing and contrast floor, grain overlay and contrast checks | Edge fitness still applies. Flat Bauhaus surfaces exclude both edges. |
| `motif` | Existing glyph slot and ink contrast | The slot stays under its own gate. |

## Choose one grammar

A recipe supplies brand defaults. An optional top-level `style` names a versioned
grammar in [references/styles](../references/styles/). Omission preserves the
original outputs. The CLI, interview and consumers read the same files. Use
`node dist/cli.js styles list` and `node dist/cli.js styles show swiss` after
building. A complete input for a Korean site follows.

```json
{
  "schemaVersion": "2026-06-30",
  "product": { "name": "Forma", "medium": "web", "locales": ["ko"] },
  "audience": ["designers"],
  "branding": {
    "recipe_override": "minimal-tech",
    "tone_vector": {
      "static_dynamic": 4, "cold_warm": 4, "serious_playful": 4,
      "classic_cutting_edge": 4, "minimal_rich": 4
    }
  },
  "style": "swiss"
}
```

```sh
node dist/cli.js build brand.json --out out/tokens.json --confirm
node dist/cli.js generate out/tokens.json --out-dir out
node dist/cli.js validate out/tokens.json --check-manifest
```

### Selection and token boundaries

- `export-conflict-free` reports `style-unknown`, `style-composition-forbidden`
  (arrays and plus-separated ids), `style-edge-conflict` and `style-palette-conflict`.
  The selected recipe keeps its identity and tone. For example, warm-creator
  with Bento uses mosaic. The original journal remains available without a pack.
- `inherit` keeps the recipe palette and the existing accent workflow.
  Neo Brutal and Terminal add web-only panel colors from `surfaceColors`.
  They preserve the underlying brand colors.
- Bauhaus uses `constrain`. Its `palette.ranges` accepts neutral OKLCH
  chroma up to 0.015. Other primitive colors must have chroma of at least
  0.1 and a hue of 15 to 35, 80 to 105 or 245 to 275 degrees, inclusive.
  Minimal-tech, enterprise and pro-emotive keep their colors even if consent
  is present. For the other seven recipes review the replacement swatches
  before setting `"acceptStylePalette": "bauhaus"`. This selects grayscale
  neutrals, a blue primary, a red hover and yellow for an existing accent.
  Both paths supply red and yellow shape tokens. Omit `visual.accent` and
  both edges. All original contrast checks still run.
- Every numeric range in `tokenConstraints` supplies a `default`. The builder
  applies these defaults to a clone, including radii and heading and display
  ratios. The h1/body ceiling stays at two. Larger scales use display.
  Typography roles use the recipe stacks. Editorial supplies Georgia, Cambria
  and serif when the recipe lacks a serif stack. Terminal binds every role
  to mono. The family limit counts distinct role stacks. Locale fallbacks
  stay inside each stack. The decision trace records the pack.
- Scalar overrides run next. Style and consent consume zero of the three
  override slots. A radius override that leaves the allowed interval triggers
  `style-token-constraint`. Adjust the override or choose another pack.
  The web-only tokens `semantic.style.border`, `actionBorder`, `offset` and
  `blur` use the declared defaults in base pixels. They stay out of video exports.
  Original primitives required by the video contract remain available and
  count as referenced on styled builds.
- A styled contract contains the entire pack under `style`, including checks
  and evidence. DESIGN.md section 11 lists principles and questions. Both HTML
  surfaces carry `data-style`. The manifest verifies these additions.

## Packs and evidence

**Swiss Grid** uses a repeatable module, shared left edges and a deliberate open
track. See [Muller-Brockmann on grids](https://openlab.citytech.cuny.edu/langecomd3504fa2019/files/2018/10/MullerBrockmann_Grid_Des-Phil.pdf)
and [Swiss web layouts](https://www.justinmind.com/blog/swiss-style-web-design-everything-you-need-to-know/).
The baseline spacing proposal (S7) remains a hypothesis for human review.
The lead spans nine of twelve columns on wide screens and ten below 768 CSS
pixels. S1 requires at least two visible grid tracks on wide screens and one
on narrow screens. S4 checks a display/body ratio of 3 to 4. S5 measures
the fraction from the rightmost content edge to the panel edge, relative
to panel width (0.166 to 0.334 to allow pixel rounding). S6 checks one
sans face for title and body and monospace for labels. Korean body wrapping
is a local convention.

**Neo Brutalism** uses strong outlines, solid panels and a crisp offset on the
primary action. Panel borders default to 3px, actions to 4px (minimum 3px)
and hard offsets to 6px (minimum 4px). [NN/g](https://www.nngroup.com/articles/neobrutalism/) and
[daisyUI](https://trends.daisyui.com/trend/neubrutalism/) describe the visual
language. Check focus visibility and contrast separately from the shadow.

**Hairline Minimal** extends the fine dividers in the
[spec sheet](../src/demo-spec-sheet.ts) to spacious unraised panels. This is
a repository convention. Essential controls must remain discernible even if
a faint divider disappears.

**Blueprint** extends the [drafting recipe](../references/recipes/blueprint.json)
with graph paper, square frames and monospaced measurements. The recipe and
pack can be selected independently. The graph pitch is a local convention.

**Editorial** pairs oversized serif titles with a shorter measure and unequal
columns, drawing on [editorial examples](https://trends.daisyui.com/trend/editorial-design/)
and the [Ernest Journal case study](https://www.smashingmagazine.com/2019/08/inspired-design-decisions-ernest-journal/).
Review full-width quotations and image placement with actual content.

**Bauhaus** arranges a red circle and a yellow square beside primary actions
on a neutral field. [Bauhaus examples](https://trends.daisyui.com/trend/bauhaus/)
and [SitePoint](https://www.sitepoint.com/nailing-detail-bauhaus-design/)
inform the shapes. The specific palette is a convention for these components.

**Bento Grid** builds on the existing mosaic. A larger lead tile signals
priority and the remaining tiles share padding. See the
[freeCodeCamp guide](https://www.freecodecamp.org/news/bento-grids-in-web-design/).
Area contrast alone cannot establish semantic priority or mobile reading order.

**Terminal Mono** uses character-based insets, tabular numerals and optional
box drawing. The mono check needs title, body, primary and nav roles.
It also checks labels when present. The digits check measures
`font-variant-numeric: tabular-nums`. See [The Monospace Web](https://owickstrom.github.io/the-monospace-web)
and [WebTUI](https://webtui.ironclad.sh/guides/style-guide). Check actual glyph
fallback and keyboard navigation manually.

**Hairline Brutal** is the single named combination. [Hairline](../references/styles/hairline.json)
owns panels and secondary controls. [Neo Brutal](../references/styles/neo-brutal.json)
owns primary borders and shadows. The combined file records these decisions and
publishes the resulting checks directly. No runtime merging is needed.

The [pack schema](../references/styles/schema.json) distinguishes primary,
secondary, convention and hypothesis evidence. Numeric ranges are local
conventions for reproducible previews. They are not historical standards or
accessibility certification. Glassmorphism, neumorphism and claymorphism are
excluded because translucent or softly modeled surfaces complicate contrast
and boundary checks. The separately gated glass edge remains available.

## Inspect rendered pages

Use the exported browser function with Playwright and a built package.

```js
import { captureStyleSnapshot, evaluateStyle, getStyle } from "design-system-builder";
import { writeFileSync } from "node:fs";

await page.evaluate(() => document.fonts.ready.then(() => true));
const snapshot = await page.evaluate(captureStyleSnapshot);
writeFileSync("snapshot.json", JSON.stringify(snapshot, null, 2));
const report = evaluateStyle(snapshot, getStyle("swiss"), { mode: "strict" });
```

Generated demos target their hero, header links and index labels. On product
pages the defaults include h1/h2 titles, paragraphs, sections/articles,
navigation links, buttons and action links (role button, .primary, .btn-primary,
.cta or data-primary). Pass role-to-selector mappings to replace defaults
for specific roles. Explicit `data-style-role` attributes have highest priority.

```js
const custom = await page.evaluate(captureStyleSnapshot, {
  selectorMap: { primary: ".buy", label: ".index", tile: ".tile" }
});
```

Use a common ancestor with a unique `data-style-group` for each cluster.
Give each ratio group one title and one body. Unmarked groups share one scope.
The [snapshot schema](../references/styles/snapshot.schema.json) records
the minimum and maximum border widths, maximum corner radius, four padding
values, visible grid track count, numeric variant, maximum shadow blur and
maximum absolute axis offset. Recollect earlier snapshots before CLI use.
Text metadata records code point count and box drawing presence. Text stays
on the page.

Each check names its principle, target roles, metric, operator and threshold.
Ranges include both endpoints. Spread measures the largest minus smallest
value within a group. Area ratio uses the largest and smallest width times
height. Type ratio uses the first two named roles in order. Family checks classify
the first declared face only, using the names in
[font-families.ts](../src/font-families.ts). The catalog holds open-license web
fonts and operating system faces. Names hashed by next/font (version 14 and
earlier) and variable builds count as the original family. Unknown faces fail.
Verify actual glyph rendering and font downloads separately. A missing target, insufficient comparison group
or language mismatch yields `not_applicable`. When a check has observations,
missing `requiredRoles` fail that check. Border checks test both extrema.
Padding checks include all four sides. Review missing coverage before
relying on a report. Press states, animation, keyboard access and reflow
require separate review.

```sh
node dist/cli.js styles check --pack swiss --snapshot snapshot.json
node dist/cli.js styles check --pack swiss --snapshot snapshot.json --waivers waivers.json --mode advisory
```

Use strict mode (default) for a declared design intent and advisory mode for
an exploratory review. An intent record such as
`{"left-edge":"Optical correction for the hanging quotation mark"}` changes
only a failing check to `waived` and keeps its observation. Blank reasons
have no effect. Strict mode exits 1 for any failure or zero applied checks after exclusions. Advisory retains failures and exits 0.
Invalid inputs exit 2. The evaluator is pure. Existing MCP build and suggest
tools accept the same brand fields.
