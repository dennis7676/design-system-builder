import { getStyle } from "./style-packs.js";
import type { TokensDocument } from "./tokens-schema.js";

const panel = ':is([data-demo-region="hero"], :where(#philosophy) .hero-panel)';
const action = ":is(.btn-primary, .demo-button)";
const ink = "var(--semantic-color-surface-foreground)";
const rule = "var(--semantic-style-border) solid";
const shadow = "var(--semantic-style-offset) var(--semantic-style-offset) var(--semantic-style-blur) " + ink;
const hardShadow = `
  ${action} { box-shadow: ${shadow}; }
  ${action}:active { transform: translate(var(--semantic-style-offset), var(--semantic-style-offset)); box-shadow: none; }
  @media (prefers-reduced-motion: reduce) { ${action}:active { transform: none; } }`;

const hairline = `
  --divider: color-mix(in oklch, ${ink} 32%, transparent);
  ${panel}, .brand-card, .table-card { border: ${rule} var(--divider); box-shadow: none; }
  .btn-ghost { border: ${rule} currentColor; box-shadow: none; }
  .spec-table, .spec-table td { border-inline: none; border-block-color: var(--divider); }`;

const poster = `
  .poster-stars { display: none; }
  .poster-nav, .poster-footer, .poster-hero, .poster-features, .poster-row, .poster-ticket, .poster-form {
    text-align: left; justify-items: start; justify-content: start;
  }
  .poster-hero .lead, .poster-ticket .lead { margin-inline: 0; }
  .poster-features, .poster-form { grid-template-columns: minmax(0, 1fr); }
  .poster-row { width: 100%; }
  .poster-hero .cta-row { align-self: start; }
  @media (min-width: 760px) {
    .poster-row { grid-template-columns: 4rem 1fr 1fr; align-items: center; }
  }
  .poster-nav, .poster-footer, main:has(.poster-hero) { width: min(72rem, 100%); margin-inline: auto; padding-inline: clamp(1rem, 4vw, 3rem); }
  .poster-nav { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; }
  .poster-nav nav { display: flex; justify-content: start; gap: .8rem; letter-spacing: .04em; }
  .cta-row { justify-content: start; }`;

const grammar: Record<string, string> = {
  swiss: `
    .spec-nav, .spec-footer { width: min(76rem, 100%); margin-inline: auto; border: 0; }
    ${panel} {
      display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 1.5rem 0;
      padding: clamp(1.25rem, 4vw, 3rem) 0; border: 0; border-block: ${rule} ${ink};
      justify-items: start; text-align: left;
    }
    ${panel} > * { grid-column: 1 / 10; min-width: 0; max-width: 100%; }
    ${panel} h1 { width: 100%; max-width: none; font-size: var(--semantic-typography-display-size);
      line-height: 1.08; font-weight: var(--semantic-typography-display-weight); }
    ${panel} .lead, .spec-index { color: inherit; }
    .spec-features { padding-block: 2rem; }
    .spec-table, .spec-table td { border-inline: 0; padding-inline-start: 0; }
    @media (max-width: 767px) {
      ${panel} > * { grid-column-end: 11; }
      ${panel} h1 { font-size: calc(3 * var(--semantic-typography-body-size)); }
      .tone-grid { grid-template-columns: minmax(0, 1fr); }
    }`,
  "neo-brutal": poster + `
    ${panel}, .poster-ticket, .brand-card {
      border: ${rule} ${ink}; padding: clamp(1.25rem, 4vw, 3.5rem);
      background: var(--semantic-style-canvas); color: var(--semantic-style-ink); box-shadow: ${shadow};
    }
    ${panel} .lead, .poster-ticket .lead { color: inherit; }
    .poster-hero { margin-block: 1.5rem; }
    .hero-panel .eyebrow { color: inherit; }
    .poster-badge, .btn-ghost { background: var(--semantic-style-paper); color: var(--semantic-style-ink); border: ${rule} ${ink}; border-radius: var(--semantic-shape-control); }
    .poster-row { background: var(--semantic-style-stripe); padding-inline: 1.5rem; color: var(--semantic-style-ink); }
    .poster-row p { color: inherit; }
    .poster-row:nth-of-type(even) { background: var(--semantic-style-alternate); }
    ${hardShadow}`,
  hairline: hairline + `
    main:has(.spec-hero) { width: 100%; padding-inline: 0; }
    ${panel} { padding: clamp(2rem, 7vw, 7rem); gap: 2rem; border-radius: 0; }
    .spec-nav, .spec-features, .spec-form, .spec-footer { padding-inline: clamp(2rem, 7vw, 7rem); }
    .spec-nav { border: 0; }
    .spec-hero h1 { font-weight: 400; }
    @media (min-width: 850px) {
      ${panel} { display: grid; grid-template-columns: 1fr 1fr; align-items: start; }
      ${panel} h1 { grid-column: 1; grid-row: 2 / 4; }
      ${panel} .lead { grid-column: 2; grid-row: 2; }
      .cta-row { grid-column: 2; grid-row: 3; }
      .tone-grid { grid-column: 1 / -1; }
    }`,
  "hairline-brutal": hairline + hardShadow + `
    ${panel} { padding: clamp(1rem, 4vw, 3rem); gap: 1.2rem; margin-block: 1rem; }
    .cta-row { width: 100%; border-top: ${rule} var(--divider); padding-block: 1.25rem .5rem; align-items: center; }
    ${action} { padding: 1rem 2rem; font-weight: 750; }
    @media (max-width: 600px) {
      .spec-hero h1 { font-size: 2rem; }
      .cta-row .btn-primary { width: calc(100% - var(--semantic-style-offset)); }
      .cta-row .btn-ghost { border: none; padding-inline: 0; }
    }`,
  blueprint: `
    ${panel} {
      position: relative; border: ${rule} var(--semantic-color-primary-default);
      --line: color-mix(in oklch, var(--semantic-color-primary-default) 14%, transparent);
      background-color: color-mix(in oklch, var(--semantic-color-primary-default) 6%, var(--semantic-color-surface-default));
      background-image: linear-gradient(var(--line) 1px, transparent 1px), linear-gradient(90deg, var(--line) 1px, transparent 1px);
      background-size: 24px 24px; padding: 4.5rem clamp(1.5rem, 5vw, 4rem) 3rem;
    }
    ${panel}::before, ${panel}::after {
      position: absolute; top: 0; left: 0; color: var(--semantic-color-primary-default);
      font: .75rem/2 var(--primitive-font-family-mono); font-variant-numeric: tabular-nums;
    }
    ${panel}::before { content: "X   0     48     96    144    192    240"; white-space: pre;
      width: 100%; padding: .45rem 0 0 .6rem; box-sizing: border-box;
      background: repeating-linear-gradient(90deg,currentColor 0 1px,transparent 1px 24px) top / 100% 6px no-repeat; }
    ${panel}::after { content: "Y   1:1"; writing-mode: vertical-rl; height: 100%; padding-top: 3rem; box-sizing: border-box;
      background: repeating-linear-gradient(currentColor 0 1px,transparent 1px 24px) left / 6px 100% no-repeat; }
    .spec-hero { margin-block: 1.5rem; }
    .spec-index { color: var(--semantic-color-primary-default); font-variant-numeric: tabular-nums; }`,
  editorial: `
    .editorial-hero { justify-items: start; text-align: left; min-height: auto; }
    ${panel} .lead { max-width: min(38em, 100%); margin-inline: 0; }
    @media (min-width: 860px) {
      ${panel} { display: grid; grid-template-columns: 1.6fr 1fr; gap: 2rem; align-items: start; }
      ${panel} h1 { grid-column: 1; grid-row: 2 / 4; }
      ${panel} .lead { grid-column: 2; grid-row: 2; }
      .editorial-hero .cta-row { grid-column: 2; grid-row: 3; }
      #philosophy .tone-grid { grid-column: 1 / -1; }
    }`,
  bauhaus: poster + `
    ${panel} {
      display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: 1rem;
      justify-items: start; text-align: left; border: 0; border-bottom: ${rule} ${ink}; padding: 2rem 0;
    }
    ${panel} > * { grid-column: 1; min-width: 0; }
    ${panel}::before, ${panel}::after { content: ""; width: min(100%, 10rem); aspect-ratio: 1; align-self: center; }
    ${panel}::before { grid-area: 1 / 2 / 3 / 3; border-radius: 50%; background: var(--semantic-style-red); }
    ${panel}::after { grid-area: 3 / 2 / 5 / 3; justify-self: end; background: var(--semantic-style-yellow); }
    .poster-row { border-width: 1px; }
    .poster-badge { border: none; padding: 0; }
    .poster-ticket, ${panel}, ${action} { box-shadow: none; background-image: none; }
    .poster-features { padding-block: 2rem; }
    .tone-grid { grid-column: 1 / -1; grid-row: 5; }
    @media (max-width: 760px) {
      ${panel} { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      ${panel} > * { grid-column: 1 / -1; }
      ${panel}::before, ${panel}::after { width: 5rem; grid-row: 1; justify-self: start; }
      ${panel}::before { grid-column: 1; }
      ${panel}::after { grid-column: 2; }
    }`,
  bento: `
    .mosaic-hero { margin: .5rem auto; width: min(94%, 76rem); grid-template-rows: repeat(2, minmax(9rem, auto)); border: 0; }
    .mosaic-grid, .mosaic-feature-row, .tone-grid { gap: 1rem; background: transparent; }
    .mosaic-tile, .tone-chip { padding: var(--semantic-space-inset); border-radius: var(--semantic-shape-control);
      border: ${rule} var(--primitive-color-neutral-100); box-shadow: none; }
    .mosaic-headline, .tone-chip:first-child { align-content: center; background: var(--primitive-color-neutral-100); color: ${ink}; }
    .hero-panel .tone-chip:first-child { grid-row: span 2; }
    .mosaic-glyph { background: var(--semantic-color-primary-default); color: var(--semantic-color-primary-foreground); }
    @media (max-width: 760px) {
      .mosaic-grid { grid-template-rows: auto; gap: .75rem; }
      .mosaic-action { grid-row: 2; }
      .mosaic-glyph { min-height: 8rem; }
    }`,
  terminal: `
    &, .brand, nav, nav a, h1, h2, h3, button, input, .lead, .spec-index {
      font-family: var(--primitive-font-family-mono); font-variant-numeric: tabular-nums; letter-spacing: 0;
    }
    ${panel} { border: ${rule} currentColor; padding: 2lh 3ch; gap: 1lh;
      color: var(--semantic-style-ink); background: var(--semantic-style-canvas); }
    ${panel} .lead { color: inherit; }
    ${panel} :is(.spec-index, .eyebrow, .btn-ghost) { color: var(--semantic-style-prompt); }
    ${panel} .btn-primary { background: var(--semantic-style-prompt); color: var(--semantic-style-canvas); }
    ${panel} .btn-ghost { border-color: currentColor; }
    .spec-hero { margin-block: 1lh; }
    .hero-panel .tone-chip { color: var(--semantic-color-surface-foreground); background: var(--semantic-color-surface-default); }
    .spec-hero h1::before { content: "> "; color: var(--semantic-style-prompt); }
    .spec-table td { padding: 1lh 2ch; }
    .spec-table .spec-index { white-space: nowrap; }`,
};

// Emit only the selected grammar and keep the unstyled templates byte-identical.
export function styleSurface(doc: TokensDocument, html: string): string {
  if (doc.meta.style === undefined) return html;
  const { id } = getStyle(doc.meta.style);
  const css = `
  body[data-style="${id}"] {
    ${panel} { ${doc.semantic.glass ? "" : "background-color: var(--semantic-color-surface-default); background-image: none;"}
      border-top: ${rule} ${ink}; border-radius: var(--semantic-shape-control); overflow-wrap: anywhere; }
    ${panel} h1 { font-family: var(--semantic-typography-display-family);
      font-size: min(var(--semantic-typography-display-size), max(2rem, 10vw)); line-height: 1.2; }
    ${panel} .lead { font-size: var(--semantic-typography-body-size); }
    &:lang(ko) :is(h1, h2, h3, p, td) { word-break: keep-all; overflow-wrap: anywhere; }
    .btn, .demo-button { border-radius: var(--semantic-shape-control); }
    .btn-primary, .style-action { background-color: var(--semantic-color-primary-default); color: var(--semantic-color-primary-foreground); }
    ${action} { border: var(--semantic-style-actionBorder) solid ${ink}; box-shadow: none; }
    .spec-nav { gap: .75rem; }
    .style-action { display: inline-block; margin-bottom: 1rem; text-decoration: none; }
    #philosophy .eyebrow { font-family: var(--primitive-font-family-mono); }
    #philosophy .hero-panel .tone-grid { min-width: 0; width: 100%; }
    .tone-chip { min-width: 0; }
    @media (max-width: 760px) {
      nav:has([data-nav-link]) { display: flex; gap: .75rem; overflow-x: auto; white-space: nowrap; }
    }
    .spec-hero > *, .poster-hero > * { min-width: 0; max-width: 100%; }
    ${grammar[id]}
  }`;
  return html.replace("<body>", `<body data-style="${id}">`)
    .replace("<h1>", '<h1 data-style-role="title">')
    .replace("</style>", () => css + "\n</style>");
}
