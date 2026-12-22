export type FontGeneric = "sans-serif" | "serif" | "monospace";
export type FontLicense = "OFL-1.1" | "Apache-2.0" | "UFL-1.0" | "platform";

/**
 * Families the style checks can classify by name. Fonts are named here, never
 * bundled. Web fonts are limited to open licenses that allow embedding and
 * redistribution. Licenses and generics follow google/fonts METADATA.pb, or the
 * license file of the publisher (see docs/locale-typography-ko.md).
 * "platform" faces ship with an operating system. Name them in a stack, but do
 * not serve or redistribute their files.
 */
export const FONT_FAMILY_CATALOG: Readonly<Record<FontLicense, Partial<Record<FontGeneric, readonly string[]>>>> = {
  "OFL-1.1": {
    "sans-serif": [
      "Albert Sans", "Anton", "Archivo", "Archivo Black", "Asap", "Atkinson Hyperlegible",
      "Baloo 2", "Barlow", "Barlow Condensed", "Be Vietnam Pro", "Bebas Neue", "Black Han Sans",
      "Bricolage Grotesque", "Cabin", "Chakra Petch", "Chivo", "Comfortaa", "Didact Gothic",
      "DM Sans", "Do Hyeon", "Dosis", "Encode Sans", "Epilogue", "Exo", "Exo 2", "Figtree",
      "Fira Sans", "Fredoka", "Gasoek One", "Geist", "Geist Sans", "Gothic A1", "Gowun Dodum",
      "Hanken Grotesk", "Heebo", "IBM Plex Sans", "IBM Plex Sans KR", "Instrument Sans", "Inter",
      "Inter Tight", "Josefin Sans", "Jost", "Jua", "Kakao Big Sans", "Kakao Small Sans", "Karla",
      "Lato", "League Spartan", "Lexend", "Lexend Deca", "Lexend Mega", "Libre Franklin",
      "LINE Seed JP", "M PLUS 1p", "M PLUS Rounded 1c", "Manrope", "Merriweather Sans",
      "Montserrat", "Mulish", "Nanum Gothic", "NanumBarunGothic", "NanumSquareRound", "Noto Sans",
      "Noto Sans Arabic", "Noto Sans Hebrew", "Noto Sans JP", "Noto Sans KR", "Noto Sans SC",
      "Noto Sans TC", "Noto Sans Thai", "Nunito", "Nunito Sans", "Onest", "Open Sans", "Orbit",
      "Orbitron", "Oswald", "Outfit", "Overpass", "Paperlogy", "Plus Jakarta Sans", "Poiret One",
      "Poppins", "Pretendard", "PT Sans", "Public Sans", "Quicksand", "Raleway", "Red Hat Display",
      "Red Hat Text", "Righteous", "Roboto", "Roboto Condensed", "Roboto Flex", "Rubik",
      "Russo One", "Schibsted Grotesk", "Sora", "Source Sans 3", "Space Grotesk", "Spoqa Han Sans",
      "Spoqa Han Sans Neo", "SUIT", "Sunflower", "Syne", "Unbounded", "Urbanist", "Varela Round",
      "Wanted Sans", "Work Sans", "Zen Kaku Gothic New",
    ],
    "serif": [
      "Abril Fatface", "Bitter", "Bodoni Moda", "Calistoga", "Cardo", "Cinzel", "Cormorant",
      "Cormorant Garamond", "Cormorant Infant", "Crimson Pro", "Crimson Text", "Diphylleia",
      "DM Serif Display", "EB Garamond", "Fraunces", "Gowun Batang", "Hahmlet", "IBM Plex Serif",
      "Instrument Serif", "Libre Baskerville", "Libre Bodoni", "Lora", "Merriweather",
      "Nanum Myeongjo", "Newsreader", "Noto Naskh Arabic", "Noto Serif", "Noto Serif JP",
      "Noto Serif KR", "Noto Serif TC", "Playfair", "Playfair Display", "Playfair Display SC",
      "PT Serif", "Roboto Serif", "Song Myung", "Source Serif 4", "Spectral", "Young Serif",
    ],
    "monospace": [
      "DM Mono", "Fira Code", "Fira Mono", "Fragment Mono", "Geist Mono", "IBM Plex Mono",
      "Inconsolata", "JetBrains Mono", "Martian Mono", "Nanum Gothic Coding", "Noto Sans Mono",
      "Roboto Mono", "Share Tech Mono", "Source Code Pro", "Space Mono", "VT323",
    ],
  },
  "Apache-2.0": {
    "sans-serif": [
      "Syncopate",
    ],
    "serif": [
      "Roboto Slab",
    ],
  },
  "UFL-1.0": {
    "sans-serif": [
      "Ubuntu",
    ],
    "monospace": [
      "Ubuntu Mono",
    ],
  },
  platform: {
    "sans-serif": [
      "Apple SD Gothic Neo", "Arial", "BlinkMacSystemFont", "Helvetica", "Helvetica Neue",
      "Malgun Gothic", "Segoe UI", "SF Pro", "SF Pro Display", "SF Pro Text", "맑은 고딕",
    ],
    serif: [
      "AppleMyungjo", "Cambria", "Georgia", "Times", "Times New Roman",
    ],
    monospace: [
      "Consolas", "Courier", "Courier New", "Menlo", "Monaco", "SF Mono", "SFMono-Regular",
    ],
  },
};

/** The declared first face, without quotes. */
export const firstFace = (stack: string) => stack.split(",")[0]!.trim().replace(/^["']|["']$/g, "");

/**
 * Comparison key for a face name. next/font up to version 14 publishes
 * "Noto Sans KR" as "__Noto_Sans_KR_d65c78". Variable builds append "Variable".
 * Spacing and case differ between stylesheets of the same family.
 */
export function fontFamilyKey(name: string): string {
  const face = name.replace(/^__(.+?)(?:_Fallback)?_[0-9a-f]{6}$/, "$1");
  const key = face.toLowerCase().replace(/[\s_-]+/g, "");
  return key.replace(/(.)variable$/, "$1");
}

const GENERIC_BY_KEY: ReadonlyMap<string, FontGeneric> = new Map(
  Object.values(FONT_FAMILY_CATALOG).flatMap(group =>
    (Object.entries(group) as [FontGeneric, readonly string[]][]).flatMap(([generic, names]) =>
      names.map((name): [string, FontGeneric] => [fontFamilyKey(name), generic]))),
);

/** Classify the declared first face only. Unknown faces need review. */
export function leadingFamily(stack: string): string {
  const face = firstFace(stack);
  const known = GENERIC_BY_KEY.get(fontFamilyKey(face));
  if (known) return known;
  const name = face.toLowerCase();
  if (/^(ui-monospace|.*\bmono(space)?)$/.test(name)) return "monospace";
  if (/^(ui-)?sans-serif$|^system-ui$|^-apple-system$/.test(name)) return "sans-serif";
  if (/^(ui-serif|.*\bserif( .*)?)$/.test(name)) return "serif";
  if (/^.*\bsans( .*)?$/.test(name)) return "sans-serif";
  return "unknown";
}
