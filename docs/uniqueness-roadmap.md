# Uniqueness roadmap — beyond expression tiers

> Status: **proposed** (2026-07-02, user feedback round). Items ship only after
> user sign-off, each as its own OpenSpec change. Context: after the
> `add-expression-tier` change, variations carry real identity (user-confirmed);
> this roadmap names the next levers, ordered by impact-per-risk.

## The governing trade

Uniqueness never comes from improvisation. Every lever below expands a
**finite, versioned combination space** (recipes × tiers × overrides × edges);
none lets the generator invent values outside `brand.json` — that would break
the byte-reproducibility seal that defines this tool.

## Levers (priority order)

| # | Lever | What it unlocks | Risk / prerequisite |
|---|-------|-----------------|---------------------|
| 1 | ~~**B3 colour-override**~~ — **SHIPPED 2026-07-02** (`unlock-accent-override`): integer hue 0–359 → coherent chromatic rotation (L fixed, C gamut-clamped) → pair floors re-proven with bounded nearest-fix (±0.06 L). `cold_warm` subsumed. 2880-cell hue probe: zero unrepairable | done |
| 2 | ~~**Per-recipe skeletons**~~ — **SHIPPED 2026-07-03** (`add-recipe-skeleton-spike` + `skeleton-batch-a/b/c`): 8 recipes each carry their own layout grammar, hash-neutral | Kills the residual "same skeleton, different clothes" reading; combination space gains a structural axis | High authoring cost — 8 skeletons × goldens; ship one recipe at a time |
| 3 | ~~**Motif tokens**~~ — **SHIPPED 2026-07-06** (`add-motif-enum`): finite motif enum (`glyph | geometric | rule-lines | none`) with deterministic concept-fit menu (`suggestMotifs`), opt-in `semantic.motif` tokens (kind/ink/scale, new `motif-kind` $type), `motif-ink-floor` non-text 3:1 gate (GATE_CATALOG, contract conditionally derived to keep no-motif builds byte-identical), all five glyph slots consume var-only; no-motif builds byte-identical (golden-proven, 434 tests) | done | done |
| 4 | **Edge-point HITL step** — **Round 1 SHIPPED 2026-07-04** (`add-edge-points`): finite edges enum + deterministic `suggestEdges()` concept-fit + texture-grain end-to-end (opacity cap 0.06, worst-case blended-background pair-floor gate) + SKILL edge-selection step; no-edge builds byte-identical (golden-proven). ~~glass stays DEFERRED~~ **Round 2 SHIPPED 2026-07-04** (`add-glass-round2`, luminance-interval gate) | done | done |
| 5 | **Interview exposure** — add expression/edge questions to the SKILL front door (today: zero amplitude questions) | The dials built in code become choosable in the actual flow | Low — docs-only |

## Edge-point decision structure (**confirmed 2026-07-02** — concept-fit proposal variant)

User verdict: HITL + curated menu + per-edge gate, **enhanced with concept-fit
suggestion** — the system proposes only edges that do not break the brand's
overall concept.

- **Suggestion = concept-fit filter (deterministic).** Each edge in the menu
  carries static fitness rules against the tone vector / recipe class (e.g.
  glass fits cutting-edge ≥ 5 cool recipes; heavy texture fits retro/warm;
  neither is offered to minimal-tech at safe). The interview step shows only
  fitting edges, each with a one-line "why this fits your concept" rationale.
  Static rules keyed on brand.json fields ⇒ reproducible proposals, no
  session-to-session drift.
- **Selection = user.** The step sits right before final confirmation —
  mirrors the export gate's `userConfirmed`; taste has no machine answer.
- **Safety = machine.** Each edge ships with its own admission gate
  (glass → contrast-floor: mandatory minimum opacity / backing fill bounding
  the effective background). An edge the gate rejects cannot build, no matter
  who asked.
- **Menu = finite.** `brand.json` gains `edges: []` over a versioned enum.
  Free-form edge requests are out — same reasoning that rejected improvised
  layout generation.

Rejected alternatives: agent-autonomous inclusion (user loses control of
"beyond-expected" moments); free-text edge requests (proposal drift across
sessions breaks reproducibility of the *process*, even if each build is
deterministic).

## Verified foundation (what this builds on)

- `add-expression-tier` (2026-07-02): safe/balanced/bold layout dial;
  balanced == pre-tier output byte-identical; 95/95 goldens.
- Essence E2E (2026-07-02): concept-fit, system-completeness,
  cross-surface/cross-tier consistency (static `:root` equality + rendered
  computed-style equality via browser probe), reproducibility — all PASS;
  cross-checked by an independent codex pipeline.

## Applications track (2026-07-03, vault PRD v2.5 M3.5)

- **R-A** ✅ (2026-07-03): Claude Design benchmarking done — see
  `docs/claude-design-benchmarking.md`. Verdicts: tab structure → R-B section
  skeleton; DS save→reuse → narrative copy only (already satisfied by
  tokens.json); Tweaks → M5/M6 override-preview candidate; style-list→multi-
  variant → SKILL.md top-3 recipe candidates; handoff-to-code → docs note;
  3+ reference-image intake → interview Phase 0 (skill layer, core untouched);
  animation component sourcing → M4 gate (normalize into motion tokens).
- **R-B** ✅ (2026-07-03): styleguide "Applications" section shipped
  (`1e0d31a`, archived `add-styleguide-applications`) — website embed, 16:9
  slides ×2, 4:5 carousel ×3, 16:9 title card + lower third, 9:16 shorts
  cover. Frame-relative type via container queries (cqw + @container
  fallbacks), skeletonHint placement map, copy-deck reuse, var-only;
  283 goldens green; EN+KO render QA with DOM overflow probe (all frames
  contained).
- Ordering: R-A feeds R-B design; R-B implementation follows the codex-dispatch pattern with the usual gates (var-only, anti-hardcode, drift goldens, render QA). Orthogonal to the 8 skeleton grammars.
- **layout-probe smoke** ✅ (2026-07-03, `62e990e`): `npm run probe:layout` —
  8 recipes × en/ko rendered in a system browser (playwright-core channels,
  graceful SKIP), asserting application-frame containment (≤2px) and
  GAP_RULES adjacency (extensible table). First run caught 7 latent
  title-slide overflows on large-display recipes → fixed with
  container-type:size + cqh type budget + line-height caps. Fault
  re-injection verified detection (16/16 FAIL on removed stage margin).
  Kept separate from `npm test` by design.
- **Interview affordances** ✅ (2026-07-03, `06543d1`): benchmarking verdicts
  ④⑤⑥ landed — cli candidate table + `branding.recipe_override`
  (reproducibility-preserving human choice, loud CONFLICTs), SKILL.md
  mood-image priors + candidate-choice/comparison-builds steps, README
  Handoff subsection. 288 tests; artifact bytes frozen.

## Commercial track (2026-07-04, Astryx benchmarking interview)

Positioning (user-confirmed): between **public OSS portfolio** and
**client-deliverable tooling** — external consumers exist, so consumability
(docs, DX, showcase quality) ranks with expressiveness. Benchmark: Meta
Astryx (150+ components, 7 themes, AI-readable docs, embedded MCP server).
DSB is a different layer — a deterministic *system generator*, not a
component box — but Astryx sets the commercial bar its outputs must meet.

Adopted points and order:

1. ~~**MCP spike (B2, early)**~~ — **SHIPPED 2026-07-04** (`add-mcp-spike`): dsb_build/dsb_validate stdio, hash parity with CLI proven over a live JSON-RPC roundtrip; full server ships with M6. Was: minimal `build`/`validate` tools exposed over
   MCP so in-house agents consume DSB natively; full server ships with M6.
2. ~~**Glass Round 2**~~ — **SHIPPED 2026-07-04** (`add-glass-round2`):
   luminance-interval contrast-floor gate (interior collapse caught — the
   case a two-extreme check passes; blur-independent by construction;
   backing opacity floor 0.6, default 0.88). Last DEFERRED edge lifted.
3. **Component expansion (B3, own components)** — **P1 SHIPPED 2026-07-04**
   (`add-component-foundation` + `component-batch-a/b/c`): 10-primitive
   registry, component-parity gate, generic state contrastPairs (disabled
   exempt, focus 3:1), specimen gallery; all 8 recipes rolled out with
   full catalog parity (365 tests). **P2 SHIPPED 2026-07-05**
   (`add-composite-foundation` + `composite-batch-a/b`): 4 composites
   (nav/table/modal/formRow, 26 leaves) via a separate P2 registry with
   registry-declared contrastTargets (10 pairs/recipe), no state-enum
   expansion, modal overlay explicitly exempt; all 8 recipes rolled out
   with full-parity asserted against the recipe directory (423 tests).
   **P3 SHIPPED 2026-07-06** (`add-pattern-foundation` +
   `pattern-batch-a/b`): 4 page-level patterns (hero/pricing/featureGrid/
   footer, 28 leaves) reusing the P2 registry shape — declared
   contrastTargets (11 pairs/recipe), featured pricing tier as named
   leaves (no state-enum growth), pattern specimens composing button/link
   primitives; all 8 recipes rolled out with full-parity asserted against
   the recipe directory (484 tests). Vocabulary now spans primitives →
   composites → patterns.
   The shadcn/Tailwind adapter (old M2.5) stays **demoted** below this.
4. **AI-consumable contract (B1) + Guarantees (B5)** — **SHIPPED 2026-07-05**
   (`add-usage-contract`): contract.json emitted with every build (consume
   do/dont, public token API, registry snapshot, GATE_CATALOG with
   validator-parity test, guarantees with proof pointers), hash-embedded
   and manifest-drift-checked; README guarantees rewritten with per-claim
   proofs (372 tests). Bonus: demo color-mix foregrounds now build-time
   contrast-gated via mixedText (M5 a11y hole closed).
5. ~~**Motif enum**~~ — **SHIPPED 2026-07-06** (`add-motif-enum`): rode the
   edge concept-fit infra as planned — motif menu + fitness CONFLICTs wired
   into recipe selection, `semantic.motif` tokens, non-text ink-floor gate,
   five demo glyph slots render glyph/geometric/rule-lines/none from vars
   (legacy no-motif path untouched, byte-identical). Note: recipes whose
   demo template has no glyph slot (e.g. enterprise → briefing) emit motif
   tokens but no demo visual — extending motif slots to the remaining
   templates is a follow-up candidate.
6. ~~**Playground hosting (B4) + M6 publish**~~ — **SHIPPED 2026-07-08**,
   user-approved 2026-07-06: playground live at
   https://dsb-playground.vercel.app (all 8 recipes' styleguide/demo/
   contract, deterministic specimens, HTTP 200 verified 2026-08-02); repo
   made public after a clean full-history gitleaks scan; MCP full server
   SHIPPED (`add-mcp-full-server`: dsb_recipes / dsb_suggest / dsb_build /
   dsb_generate / dsb_validate, package-root recipes resolution so npm
   installs work from any cwd); **npm publish DONE** —
   `design-system-builder@0.1.0` live on the public registry since
   2026-07-08T02:04Z. M6 is closed.

M4 video extension and M5 hardening keep their places after the above;
hygiene items ride along in any session.

## Releases

`0.1.0` — 2026-07-08. First public cut: M6 (playground + public repo +
full MCP server).

`0.2.0` — the eight commits that landed after 0.1.0, all on main as of
2026-08-02:

- **M4 video adapter completed** — `M4-a` per-recipe video-contract parity
  gate, `M4-b` gradient + shadow realization, `M4-c` `loadFont` codegen
  (`fonts.video.ts`), `M4-d` Remotion example proving the
  brand → tokens → video-adapter → render chain end to end.
- **Two recipes** — `medical-clinical` (d10, teal clinical tone gap) and
  `blueprint` (d11, cyanotype/drafting look). Recipe count 8 → 10.
- **Hero imagery advisory** — build tells the operator when a hero image
  is likely to carry the design.
- **Interview seeding** — industry reference lookups
  (`references/industry/`).
- **`product.locales` defaults to `["ko"]`** — Korean-first surfaces.
- **Docs** — stale differentiation-plan and SKILL.md stub claims
  corrected.

Gates at cut time: 532 tests + `tsc --noEmit` clean on main;
`prepublishOnly` re-runs both. Releases need an interactive `npm login`
first — it prompts for a username, so it cannot run inside an agent
session.

`0.3.0` - 2026-12-20. Style packs and rendered-page checks.

- **Nine style packs** select a layout independently of all ten recipes,
  including the explicit Hairline Brutal combination.
- **Build and handoff** carry opt-in constraints through web tokens, both HTML
  surfaces, DESIGN.md section 11 and the usage contract.
- **Style checks** publish the snapshot schema, browser capture function and
  strict or advisory CLI with recorded waivers.
- **Interview** adds an optional style choice after brand personality.
  Existing MCP build and suggest tools handle the same input.
