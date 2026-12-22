import { getStyle, type StylePack } from "./style-packs.js";
import { EXPRESSION_TIERS } from "./brand-schema.js";
import {
  COMPONENT_P1_REGISTRY,
  COMPONENT_P1_ROLLOUT,
  COMPONENT_P2_COMPOSITES,
  COMPONENT_P2_ROLLOUT,
  COMPONENT_P3_PATTERNS,
  COMPONENT_P3_ROLLOUT,
  COMPONENT_STATES,
  type ComponentCompositeDefinition,
  type ComponentPrimitiveDefinition,
} from "./component-registry.js";
import { EXPORT_GATE_CODES } from "./gate.js";
import { iconStandard, type IconStandard } from "./icon-standard.js";
import { MOTION_EASING_PRESETS } from "./motion-easing.js";
import { RECIPE_ORDER } from "./recipe-selection.js";
import { VIDEO_SKIPPED_TYPES } from "./transformer.js";
import {
  CONTRAST_ROLES,
  CONTRAST_STATES,
  DIMENSION_UNITS,
  LEAF_TYPES,
  MIN_RATIO,
  SKELETONS,
  TOKEN_CLASS_PATTERNS,
  type TokensDocument,
} from "./tokens-schema.js";
import { computeTokenHash } from "./validator.js";
import { VIDEO_CONTRACT } from "./video-contract.js";

export const GENERATED_ARTIFACTS = [
  "tokens.css",
  "fonts.css",
  "tokens.ts",
  "styleguide.html",
  "DESIGN.md",
  "demo.html",
  "contract.json",
] as const;

export const GATE_CATALOG = {
  "export-brand-fields": "brand.json is structurally complete and every finite field is in range.",
  "export-conflict-free": "Recipe selection and requested overrides have no blocking conflicts.",
  "export-recipe-selected": "A concrete recipe is selected before tokens are built.",
  "export-override-limit": "At most three override axes are applied in one build.",
  "export-user-confirmed": "The caller explicitly confirms generation after reviewing the selected recipe.",
  "class-missing": "Every token leaf declares a portability class.",
  "class-invalid": "Token leaf classes are limited to portable, adapter-derived, or target-only:<target>.",
  "alias-unresolved": "Alias references resolve to an existing token path.",
  "alias-cycle": "Alias references do not form cycles.",
  "alias-type": "Alias references preserve the declared leaf type.",
  "unit-invalid": "Dimension and duration leaves use normalized intent units.",
  "cubic-bezier-invalid": "Motion easing leaves use finite four-point cubic-bezier tuples.",
  "orphan-token": "Portable primitive leaves should be consumed by semantic or component aliases.",
  "component-parity": "Rolled-out recipes expose the exact component path registry for each rollout set.",
  "video-contract-parity": "Rolled-out recipes realize every path declared by the static video contract manifest.",
  "texture-opacity-invalid": "Texture overlay opacity is a numeric token.",
  "texture-opacity-cap": "Texture overlay opacity stays below the shipped cap.",
  "texture-contrast-unparseable": "Texture worst-case blended contrast colors must parse.",
  "texture-contrast-fail": "Texture worst-case blended backgrounds meet contrast floors.",
  "glass-opacity-floor": "Glass backing opacity stays inside the statically provable interval.",
  "glass-contrast-unparseable": "Glass contrast colors must parse.",
  "glass-contrast-collapse": "Glass foreground luminance cannot collapse inside the reachable background interval.",
  "glass-contrast-fail": "Glass worst-case interval contrast meets role floors.",
  "style-token-constraint": "The selected style bounds geometry, palette and typography.",
  "motif-ink-floor": "Motif ink stays visible against the hero-panel background at the non-text floor.",
  "contrast-unresolved": "Every contrastPair foreground and background resolves to a color.",
  "contrast-unparseable": "Every contrastPair color can be parsed for WCAG math.",
  "contrast-fail": "Every non-disabled contrastPair meets its role floor.",
  "contrast-exempt": "Disabled controls record the WCAG incidental-content exemption.",
  "foreground-missing": "Semantic background roles expose a paired foreground role.",
  "trace-coverage": "Decision traces cover the core token categories present in the document.",
  "intent-leak": "Intent rationale avoids physical implementation values.",
  "manifest-drift": "Generated surfaces embed the current builtFromTokenHash.",
  "surface-incomplete": "Generated surfaces contain the required manifest sections or demo regions.",
  "a11y-record": "Generated documentation records every contrastPair result.",
  "motion-reduce-missing": "Motion tokens require reduced-motion records in generated surfaces.",
} as const;

export type GateCode = keyof typeof GATE_CATALOG;

export interface UsageContract {
  readonly style?: StylePack;
  readonly contractVersion: 1;
  readonly builtFromTokenHash: string;
  readonly artifacts: readonly string[];
  readonly consume: {
    readonly do: readonly string[];
    readonly dont: readonly string[];
  };
  readonly tokens: Record<string, unknown>;
  readonly components: Record<string, unknown>;
  readonly icons: IconStandard;
  readonly video: {
    readonly realizablePaths: readonly string[];
    readonly skippedTypes: readonly string[];
    readonly gate: "video-contract-parity";
  };
  readonly gates: ReadonlyArray<{ readonly code: string; readonly purpose: string }>;
  readonly accessibility: Record<string, unknown>;
  readonly enums: Record<string, unknown>;
  readonly guarantees: ReadonlyArray<{ readonly claim: string; readonly proof: string }>;
}

export function buildContract(doc: TokensDocument): UsageContract {
  return {
    contractVersion: 1,
    builtFromTokenHash: computeTokenHash(doc),
    artifacts: [...GENERATED_ARTIFACTS],
    consume: {
      do: [
        "Consume semantic token CSS variables (--semantic-*) for product surfaces.",
        "Consume component token CSS variables (--component-*) for primitive component states.",
        "Use contrastPairs as the allowed foreground/background registry.",
        "Treat generated files as read-only outputs and regenerate them from tokens.json.",
      ],
      dont: [
        "Do not consume primitive token variables directly in product code.",
        "Do not copy physical literals from generated CSS, HTML, or markdown into source code.",
        "Do not create foreground/background combinations outside contrastPairs or documented component states.",
        "Do not edit generated artifacts by hand to repair drift.",
      ],
    },
    tokens: {
      publicPrefixes: ["--semantic-", "--component-"],
      internalPrefixes: ["--primitive-"],
      classes: [...TOKEN_CLASS_PATTERNS],
      units: [...DIMENSION_UNITS],
      leafTypes: leafTypesFor(doc),
      contrastRoles: [...CONTRAST_ROLES],
      contrastStates: [...CONTRAST_STATES],
    },
    components: {
      rolloutRecipes: [...COMPONENT_P1_ROLLOUT],
      states: [...COMPONENT_STATES],
      registry: primitiveRegistrySnapshot(COMPONENT_P1_REGISTRY),
      p2RolloutRecipes: [...COMPONENT_P2_ROLLOUT],
      composites: compositeRegistrySnapshot(COMPONENT_P2_COMPOSITES),
      p3RolloutRecipes: [...COMPONENT_P3_ROLLOUT],
      patterns: compositeRegistrySnapshot(COMPONENT_P3_PATTERNS),
    },
    icons: iconStandard(doc),
    video: {
      realizablePaths: [...videoContractPaths(doc.meta.recipe)],
      skippedTypes: [...VIDEO_SKIPPED_TYPES],
      gate: "video-contract-parity",
    },
    ...(doc.meta.style !== undefined ? { style: getStyle(doc.meta.style) } : {}),
    gates: gateEntriesFor(doc),
    accessibility: {
      minRatio: { ...MIN_RATIO },
      disabledExemption: "Disabled controls are exempt from WCAG 1.4.3 text floors and are recorded as contrast-exempt.",
      gradientRule: "Gradient backgrounds are checked at the worst contrast stop.",
      demoDerivedTextRule: "Demo foreground color-mix values are checked at build time with OKLCH interpolation.",
    },
    enums: {
      recipes: [...RECIPE_ORDER],
      expression: [...EXPRESSION_TIERS],
      skeletons: [...SKELETONS],
      motionPresets: Object.keys(MOTION_EASING_PRESETS),
      motionPresetCurves: MOTION_EASING_PRESETS,
      exportGateCodes: [...EXPORT_GATE_CODES],
    },
    guarantees: [
      {
        claim: "Same input tokens produce deterministic contract bytes.",
        proof: "golden/contract.test.ts byte-golden and deterministic-bytes test.",
      },
      {
        claim: "WCAG contrast is gated for contrastPairs, gradients, glass, texture overlays, and demo derived foregrounds.",
        proof: "src/validator.ts contrast-fail/texture-contrast-fail/glass-contrast-fail and src/render-utils.ts mixedText.",
      },
      {
        claim: "Generated surfaces stay tied to the source token hash.",
        proof: "src/manifest.ts manifest-drift checks builtFromTokenHash on styleguide, DESIGN.md, demo.html, and contract.json.",
      },
      {
        claim: "The component registry surface follows the code registry.",
        proof: "src/component-registry.ts COMPONENT_P1_REGISTRY, COMPONENT_P2_COMPOSITES, and COMPONENT_P3_PATTERNS plus golden/contract.test.ts registry flow assertion.",
      },
      {
        claim: "The video-realizable token surface follows the static per-recipe video contract without mutating tokens.json.",
        proof: "src/video-contract.ts VIDEO_CONTRACT plus golden/video-contract.test.ts parity, seal, and deterministic contract assertions.",
      },
      {
        claim: "Regression safety is enforced by the golden test suite.",
        proof: "Run npm test.",
      },
    ],
  };
}

function leafTypesFor(doc: TokensDocument): readonly string[] {
  if (hasMotifTokens(doc)) return [...LEAF_TYPES];
  return LEAF_TYPES.filter((type) => type !== "motif-kind");
}

function gateEntriesFor(doc: TokensDocument): ReadonlyArray<{ readonly code: string; readonly purpose: string }> {
  const motif = hasMotifTokens(doc);
  return Object.entries(GATE_CATALOG)
    .filter(([code]) => doc.meta.style !== undefined || code !== "style-token-constraint")
    .filter(([code]) => motif || code !== "motif-ink-floor")
    .map(([code, purpose]) => ({ code, purpose }));
}

function hasMotifTokens(doc: TokensDocument): boolean {
  return Object.hasOwn(doc.semantic, "motif");
}

function videoContractPaths(recipe: string): readonly string[] {
  if (!isVideoContractRecipe(recipe)) return [];
  return VIDEO_CONTRACT[recipe];
}

function isVideoContractRecipe(recipe: string): recipe is keyof typeof VIDEO_CONTRACT {
  return Object.hasOwn(VIDEO_CONTRACT, recipe);
}

function primitiveRegistrySnapshot(
  registry: readonly ComponentPrimitiveDefinition[],
): ReadonlyArray<Record<string, unknown>> {
  return registry.map((definition) => ({
    name: definition.name,
    variants: [...(definition.variants ?? [])],
    baseProperties: [...definition.baseProperties],
    stateProperties: [...(definition.stateProperties ?? [])],
    contrastRole: definition.contrastRole ?? null,
    focusIndicator: definition.focusIndicator ?? null,
  }));
}

function compositeRegistrySnapshot(
  registry: readonly ComponentCompositeDefinition[],
): ReadonlyArray<Record<string, unknown>> {
  return registry.map((definition) => ({
    name: definition.name,
    leafPaths: [...definition.leafPaths],
    contrastTargets: definition.contrastTargets.map((target) => ({
      fg: target.fg,
      bg: target.bg,
      role: target.role,
      ...(target.minRatio !== undefined ? { minRatio: target.minRatio } : {}),
    })),
    exemptions: definition.exemptions.map((exemption) => ({
      path: exemption.path,
      reason: exemption.reason,
      exemption: exemption.exemption,
    })),
  }));
}

export function buildContractJson(doc: TokensDocument): string {
  return `${JSON.stringify(buildContract(doc), null, 2)}\n`;
}
