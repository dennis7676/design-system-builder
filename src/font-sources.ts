import { resolveToken, tokenEntries, tokenMap } from "./surface-data.js";
import type { TokensDocument } from "./tokens-schema.js";

export type FontSourceKind = "google" | "css-url" | "font-face" | "system";

export interface WebfontSource {
  readonly family: string;
  readonly kind: "google" | "css-url" | "font-face";
  /** Stylesheet address. A "font-face" source has a data URL that holds `css`. */
  readonly url: string;
  /** Rules to inline instead of linking. Only "font-face" sources have them. */
  readonly css?: string;
}

export interface WebfontCollection {
  readonly sources: readonly WebfontSource[];
  readonly missingFamilies: readonly string[];
}

export const GOOGLE_FONT_FAMILIES = [
  "Cormorant Garamond",
  "DM Sans",
  "IBM Plex Mono",
  "IBM Plex Sans",
  "IBM Plex Sans KR",
  "Inter",
  "JetBrains Mono",
  "Lexend",
  "Merriweather",
  "Noto Serif KR",
  "Nunito",
  "Poppins",
  "Public Sans",
  "Source Sans 3",
  "Source Serif 4",
  "Space Grotesk",
  "Space Mono",
] as const;

export const CSS_URL_FONT_SOURCES = {
  SUIT: "https://cdn.jsdelivr.net/gh/sun-typeface/SUIT@2/fonts/static/woff2/SUIT.css",
  Pretendard: "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css",
  "Pretendard Variable": "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css",
} as const satisfies Readonly<Record<string, string>>;

/**
 * Families whose publisher stylesheet gives every weight its own family name
 * and no font-weight. Linking that sheet makes browsers fake bold titles from
 * the regular file. The faces are declared here with their weights instead.
 * The files stay on the publisher's host.
 */
export const FONT_FACE_SOURCES: Readonly<Record<string, readonly { readonly weight: number; readonly url: string }[]>> = {
  NanumSquareRound: ([["L", 300], ["R", 400], ["B", 700], ["EB", 800]] as const).map(([suffix, weight]) => ({
    weight,
    url: `https://hangeul.pstatic.net/hangeul_static/webfont/NanumSquareRound/NanumSquareRound${suffix}.woff2`,
  })),
};

export const SYSTEM_FONT_FAMILIES = [
  "-apple-system",
  "Apple SD Gothic Neo",
  "Cambria",
  "Georgia",
  "monospace",
  "sans-serif",
  "serif",
  "system-ui",
  "ui-monospace",
] as const;

export function fontSourceKinds(family: string): readonly FontSourceKind[] {
  const kinds: FontSourceKind[] = [];
  if ((GOOGLE_FONT_FAMILIES as readonly string[]).includes(family)) kinds.push("google");
  if (Object.hasOwn(CSS_URL_FONT_SOURCES, family)) kinds.push("css-url");
  if (Object.hasOwn(FONT_FACE_SOURCES, family)) kinds.push("font-face");
  if ((SYSTEM_FONT_FAMILIES as readonly string[]).includes(family)) kinds.push("system");
  return kinds;
}

export function fontSourceKind(family: string): FontSourceKind | undefined {
  const kinds = fontSourceKinds(family);
  return kinds.length === 1 ? kinds[0] : undefined;
}

export function collectWebfonts(doc: TokensDocument): WebfontCollection {
  const weights = collectFontWeights(doc);
  const sources: WebfontSource[] = [];
  const missingFamilies: string[] = [];

  for (const family of collectFontFamilies(doc)) {
    const kind = fontSourceKind(family);
    if (kind === undefined) {
      missingFamilies.push(family);
      continue;
    }
    if (kind === "system") continue;
    if (kind === "google") {
      sources.push({ family, kind, url: googleCss2Url(family, weights) });
      continue;
    }
    const url = stylesheetUrl(family);
    if (url === undefined) {
      missingFamilies.push(family);
      continue;
    }
    const css = fontFaceCss(family);
    sources.push({ family, kind, url, ...(css !== undefined ? { css } : {}) });
  }

  return { sources, missingFamilies };
}

export function googleCss2Url(family: string, weights: readonly number[]): string {
  return `https://fonts.googleapis.com/css2?family=${family.replaceAll(" ", "+")}:wght@${weights.join(";")}&display=swap`;
}

export function webfontHeadTags(doc: TokensDocument): readonly string[] {
  const webfonts = collectWebfonts(doc);
  const tags: string[] = [];
  if (webfonts.sources.some((source) => source.kind === "google")) {
    tags.push('<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>');
  }
  for (const source of webfonts.sources) {
    tags.push(source.css !== undefined ? `<style>${source.css}</style>` : `<link rel="stylesheet" href="${source.url}">`);
  }
  for (const family of webfonts.missingFamilies) {
    tags.push(`<!-- webfont: no source for ${commentText(family)} -->`);
  }
  return tags;
}

/** CSS ignores @import rules that follow any other rule, so the faces go last. */
export function webfontImportCss(doc: TokensDocument): string {
  const { sources } = collectWebfonts(doc);
  return [
    ...sources.filter((source) => source.css === undefined).map((source) => `@import url("${source.url}");`),
    ...sources.flatMap((source) => source.css ?? []),
  ].join("\n");
}

export function fontFaceCss(family: string): string | undefined {
  if (!Object.hasOwn(FONT_FACE_SOURCES, family)) return undefined;
  return FONT_FACE_SOURCES[family]!
    .map(({ weight, url }) =>
      `@font-face { font-family: "${family}"; font-style: normal; font-weight: ${weight}; font-display: swap; src: url("${url}") format("woff2"); }`)
    .join("\n");
}

function collectFontFamilies(doc: TokensDocument): readonly string[] {
  const leaves = tokenMap(doc);
  const seen = new Set<string>();
  const families: string[] = [];
  for (const entry of tokenEntries(doc)) {
    if (entry.leaf.$type !== "fontFamily") continue;
    const resolved = resolveToken(entry.path, leaves);
    if (!Array.isArray(resolved.$value)) continue;
    for (const family of resolved.$value) {
      if (seen.has(family)) continue;
      seen.add(family);
      families.push(family);
    }
  }
  return families;
}

function collectFontWeights(doc: TokensDocument): readonly number[] {
  const leaves = tokenMap(doc);
  const weights = new Set<number>([400, 700]);
  for (const entry of tokenEntries(doc)) {
    if (entry.leaf.$type !== "fontWeight") continue;
    const value = resolveToken(entry.path, leaves).$value;
    if (typeof value === "number") weights.add(value);
  }
  return [...weights].sort((a, b) => a - b);
}

/** One loadable stylesheet address for a "css-url" or "font-face" family. */
export function stylesheetUrl(family: string): string | undefined {
  const faces = fontFaceCss(family);
  if (faces !== undefined) return `data:text/css,${encodeURIComponent(faces)}`;
  for (const [name, url] of Object.entries(CSS_URL_FONT_SOURCES)) {
    if (name === family) return url;
  }
  return undefined;
}

function commentText(value: string): string {
  return value.replaceAll("--", "- -").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}
