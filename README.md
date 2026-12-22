# design-system-builder

**브랜드 컨셉 하나로 디자인 시스템을 정의하고, 그 시스템으로 일관된 산출물들을
찍어내는 생성기.** 웹사이트 한 장, 이벤트 페이지 한 장을 만드는 도구가 아니라 —
① 원하는 컨셉에 맞게 ② 디자인 시스템을 정의하고 ③ 일관성을 유지한 채 산출물을
베리에이션하는 것이 목적이다.

같은 입력이면 언제나 바이트 단위로 같은 결과가 나온다(재현성), 그리고 모든 색
조합은 출고 전에 WCAG 접근성 게이트를 기계적으로 통과한다(결정적 안전). 이 두
가지가 이 도구의 존재 이유다.

## 어떻게 동작하는가 (파이프라인)

```
인터뷰(스킬)  →  brand.json  →  tokens.json  →  5개 산출물
 컨셉 질문        컨셉 확정       디자인 시스템      DESIGN.md / styleguide.html
 (5축 톤 등)      (재현성 봉인)    (intent SSOT)     / demo.html / tokens.css / contract.json
```

1. **인터뷰** — 대화형 질문(감정→색, Semantic Differential 5축)으로 브랜드의
   톤을 수치화한다. 결과는 `brand.json`으로 봉인되며, 여기서부터는 전부 결정적.
2. **레시피 선택** — 5축 톤 벡터를 10개 **레시피**(검증된 디자인 패밀리)와
   매칭한다. 하드 제약 필터 → 유클리드 거리 → 최근접 선택.
3. **빌드** — 레시피의 토큰 트리를 복제하고 사용자의 다이얼(아래)을 적용해
   `tokens.json`(intent 전용 SSOT)을 만든다.
4. **생성** — 토큰 하나에서 산출물 5종이 나온다. 전부 같은 토큰값을 소비하므로
   서로 어긋날 수 없다.

## 무엇을 고를 수 있는가 (조합 공간)

| 다이얼 | 선택지 | 효과 |
|---|---|---|
| **recipe** (자동 매칭) | minimal-tech · enterprise · luxury · retro · expressive · pro-emotive · warm-creator · creative-multiscale · medical-clinical · blueprint | 색·타이포·곡률·그림자·그라데이션 — 브랜드의 뼈대 |
| **style** (선택) | 스위스 그리드 등 9종 중 하나 | 그리드, 정렬, 선, 그림자, 글자 위계를 정합니다. |
| **expression** | `safe` · `balanced` · `bold` | 레이아웃 진폭 — 정돈된 대칭 ↔ split 히어로·비대칭 스포트라이트. 색·대비는 불변 |
| **overrides** | radius(tighter/looser) · motion speed(snappier/calmer) | 스칼라 미세조정 (대비 안전) |
| **locales** | `["ko"]` | 한글 대응 — 성격 정합 폰트 스택(세리프→Noto Serif KR, 고딕→Pretendard) + 어절 줄바꿈·행간 보정·한글 카피 |

## 스타일 팩

레시피는 브랜드의 색과 글꼴을 정합니다. 스타일 팩은 화면을 구성하는 규칙을
정합니다. `brand.json`의 최상위에 `"style": "swiss"`를 추가하면 제목, 설명,
주요 버튼의 왼쪽 시작선을 맞추고 12열 중 2~3열을 비웁니다. 스타일을 선택하면
팩의 첫 번째 권장 골격을 사용합니다. 10개 레시피 모두 9개 팩과 조합할 수 있습니다.
스타일을 생략하면 기존 결과를 유지합니다.

```sh
node dist/cli.js styles list
node dist/cli.js styles show swiss
node dist/cli.js styles check --pack swiss --snapshot snapshot.json --mode strict
```

스위스 그리드, 네오 브루털리즘, 헤어라인 미니멀, 블루프린트, 에디토리얼,
바우하우스, 벤토 그리드, 터미널 모노, 헤어라인 브루털 중 하나를 고릅니다.
두 스타일을 함께 쓰려면 결합 팩 `hairline-brutal`을 선택합니다. 바우하우스는
허용 범위에 있는 레시피 색을 유지합니다. 범위를 벗어날 때만 교체할 색을
검토한 후 `"acceptStylePalette": "bauhaus"`를 함께 명시합니다.

브라우저에서 `page.evaluate(captureStyleSnapshot)`으로 화면을 수집합니다.
기본 선택자가 맞지 않으면 두 번째 인자에 `{ selectorMap: { primary: ".buy" } }`를
지정합니다. 예전 스냅샷은 네 변의 값이 필요하므로 다시 수집합니다. 엄격 모드에서는
위반이 있거나 적용한 검사가 0건이면 종료 코드 1을 반환합니다.

[스타일 팩 가이드](docs/style-packs.md)에서 권장 골격, 입력 예제, 브라우저
스냅샷 수집법과 검사 예외를 확인할 수 있습니다. 원칙과 판정 질문은
`DESIGN.md` 11절에, 검사 정의는 `contract.json`의 `style`에 기록됩니다.

## 무엇이 나오는가 (산출물 5종)

| 산출물 | 용도 |
|---|---|
| `DESIGN.md` | 디자인 철학·결정 트레이스 — 왜 이 값인지의 기록 |
| `styleguide.html` | 토큰 카탈로그 + 컴포넌트 플레이그라운드 — 시스템의 레퍼런스 |
| `demo.html` | 실제 제품 레이아웃(nav·hero·features·form·footer)에 시스템을 적용한 실물 — expression tier가 여기서 드러난다 |
| `tokens.css` | CSS 변수(`--semantic-*`) — 실제 프로젝트가 소비하는 어댑터 산출물 |
| `contract.json` | AI·도구가 읽는 사용 계약 — 소비 규칙, 공개 토큰 API, 컴포넌트 레지스트리, 게이트 증명 |

드리프트를 판정하는 표면(`styleguide.html` · `DESIGN.md` · `demo.html` ·
`contract.json`)에는 `builtFromTokenHash`가 박혀 있어, 토큰과 어긋난
산출물은 `validate --check-manifest`가 기계적으로 잡아낸다.

### Handoff

`tokens.css`와 `DESIGN.md`는 다른 도구로 넘기는 handoff 객체이기도 하다.
`tokens.css`는 CSS custom properties를 소비하는 어디든 import할 수 있고,
`DESIGN.md`는 Claude Design의 custom design system이나 다른 LLM/사람에게
전달하는 시스템 스펙으로 그대로 쓸 수 있다.

## 무엇이 보장되는가

- **재현성** — 같은 `brand.json` → 바이트 동일 산출물. 증명:
  `computeTokenHash`와 `golden/contract.test.ts`의 contract byte-golden.
- **접근성** — `contrastPairs` 전체, 그라데이션 최악 stop, texture/glass 엣지,
  demo 파생 전경색까지 WCAG 대비를 통과해야 한다. 증명: `contrast-fail` ·
  `texture-contrast-fail` · `glass-contrast-fail` 게이트와 `mixedText` helper,
  `golden/demo.test.ts`의 8 recipe × 9 skeleton sweep.
- **일관성** — manifest 표면은 같은 `builtFromTokenHash`를 품고, 어긋나면
  `manifest-drift`가 막는다. 증명: `src/manifest.ts`와
  `validate --check-manifest`.
- **회귀 안전** — golden 테스트 372개와 R1 키스톤(기준 레시피 해시 불변)이
  모든 변경마다 돈다. 증명: `npm test`.
- **기계 판독 계약** — `contract.json`은 공개/내부 토큰 경계, 컴포넌트 레지스트리,
  게이트 카탈로그, 보장과 proof pointer를 담는다. 증명:
  `src/contract.ts`와 `golden/contract.test.ts`.

## 사용법 (CLI)

```bash
npm install
npx tsx src/cli.ts build   <brand.json> --out <tokens.json> --confirm
npx tsx src/cli.ts generate <tokens.json> --out-dir <dir>
npx tsx src/cli.ts validate <tokens.json> --check-manifest
```

인터뷰 프런트도어는 Claude Code 스킬(SKILL.md)로 제공된다 — 대화로 brand.json을
만들고 위 CLI를 자동 실행한다.

## MCP

로컬 MCP 클라이언트에서는 stdio 서버로 등록한다. 전체 파이프라인을 5개
도구로 제공한다: `dsb_recipes`(카탈로그) / `dsb_suggest`(read-only
concept-fit 미리보기) / `dsb_build` / `dsb_generate`(산출물 쓰기, `outDir`
필수·비어있지 않으면 `force` 요구) / `dsb_validate`. recipes 경로는 패키지
루트 기준으로 해석되므로 어느 cwd에서 띄워도 동작한다.

```json
{
  "mcpServers": {
    "design-system-builder": {
      "command": "npx",
      "args": ["-y", "-p", "design-system-builder", "design-system-builder-mcp"]
    }
  }
}
```

레포 체크아웃에서는 `"command": "npx", "args": ["tsx", "src/mcp-server.ts"]`,
npm 설치본에서는 `design-system-builder-mcp` 바이너리를 직접 지정해도 된다.

## 타이포그래피 시스템

- **타입 스케일**: recipe의 4단 앵커(caption/body/heading/display)에서 특성
  비율을 유도(`meta.typeScale.ratio` = √(display/body), 해시 제외 echo).
  중간 단 h2/h3는 body→heading 구간의 기하 보간(ρ^⅓, ρ^⅔)으로 파생.
- **semantic 6롤**: `display / h1 / h2 / h3 / body / caption` — 각 롤은
  family·size·weight·lineHeight·tracking 묶음. demo/styleguide는 롤 변수만
  소비(롤 요소에 리터럴 rem/px 금지, G-T5 게이트).
- **위계 게이트**: h1/body ∈ [1.25, 2.0] + 램프 단조 증가 (KRDS 1.25–1.5
  안전밴드 근거, G-T3).
- **ko 조판**: keep-all·자간 중화(음수만)·본문 행간 플로어 1.7·자수 기반
  measure(본문 ≈35em, 제목 ≈15em) — 전부 생성기 ko 경로, 토큰 오염 없음.
  근거·수치 SSOT: [docs/locale-typography-ko.md](docs/locale-typography-ko.md)

## 폰트 에셋 (한글)

한글 아이덴티티를 위해 무료 폰트(전부 SIL OFL 계열)를 에셋으로 채택한다.
빌드는 폰트를 fetch하지 않고 **지명만** 하므로(외부의존 0), 설치된 환경에서
레시피 성격이 한글로 이어진다. 정본 표·설치법·조판 규칙:
**[docs/locale-typography-ko.md](docs/locale-typography-ko.md)**

핵심: Pretendard(고딕 전반) · Noto Serif KR(세리프) · IBM Plex Sans KR(enterprise 지명) · SUIT(creative-multiscale 지명) · NanumSquareRound(warm-creator 지명) · Gowun Batang/Dodum · Nanum Myeongjo · Paperlogy(디스플레이).

## 아이콘

제품 하나에 아이콘 세트 하나를 씁니다. 기본 세트는 [Lucide](https://lucide.dev)이고
라이선스는 ISC, 일부 아이콘은 MIT입니다. 이미 다른 세트를 쓰는 제품은 그 세트를
유지하고 크기와 선 굵기만 맞춥니다. 아이콘 파일은 이 저장소에 없습니다.

| 이름 | 크기 | 쓰는 곳 |
|---|---|---|
| `sm` | 16px | 본문이나 캡션 옆 |
| `md` | 20px | 버튼, 입력창, 메뉴 |
| `lg` | 24px | 제목 옆, 단독 아이콘 |

선 굵기는 크기와 관계없이 1.5px로 유지합니다. 패널 테두리가 2px 이상인
스타일(`neo-brutal`)에서는 2px입니다. 이 크기와 굵기는 이 저장소의 관례입니다.

```tsx
import { Search } from "lucide-react";

<button aria-label="검색"><Search size={20} strokeWidth={1.5} nonScalingStroke /></button>
```

`nonScalingStroke`가 없는 이전 버전에서는 `absoluteStrokeWidth`를 씁니다. 전체 기준은
`contract.json`의 `icons`와 `DESIGN.md` 12절에 기록됩니다.

## 기술 계약 (요약)

- **intent-only SSOT**: `tokens.json`은 의도값만 담는다(`space.comfortable` →
  어댑터가 `web: 1rem`으로 실현). 실현값(rem/ms/oklch)은 SSOT가 아니다.
- **`$class`**: 모든 leaf는 `portable` / `adapter-derived` / `target-only:<target>`.
- **tokenHash / 드리프트 계약**: intent 서브트리(meta 제외)의 해시. manifest 표면이
  `builtFromTokenHash`를 임베드 → `validate --check-manifest`가 재계산 비교.
  meta(expression/locales 에코)는 해시에 안 들어간다.
- **contrastPairs**: fg/bg 쌍 레지스트리(role · state · minRatio) — WCAG 게이트의 입력.
- **validator 게이트**: alias 그래프 · `$class` 커버리지 · 타입/단위 · WCAG 대비 ·
  전경 페어링 · 조건부 motion-reduce · 표면 드리프트.
- **R1 키스톤**: 기준 레시피(minimal-tech) 무옵션 빌드 해시 = `golden/sample.tokens.json`.
  모든 증분이 이 불변식을 지켜야 한다.

## 스코프와 로드맵

- 현재 스코프: **web 단일 타깃** (M2/M3). 영상(Remotion) 어댑터는 M4.
- 진행 SSOT: 볼트 `prd_2026-06-29_design-system-builder-skill.md` (M0~M6)
- 고유성 레버: [docs/uniqueness-roadmap.md](docs/uniqueness-roadmap.md) —
  ~~B3 색 해제~~(✅ 2026-07-02 `visual.accent` hue 0–359, 대비 재유도+최근접 보정) → per-recipe 골격 → 모티프 → **엣지포인트**(컨셉 정합 제안형
  HITL+메뉴+게이트) → 모션 어휘(시스템 내부 DSL)
- 어휘 티어: [docs/expressive-vocabulary-roadmap.md](docs/expressive-vocabulary-roadmap.md)

## License

MIT, [LICENSE](./LICENSE). 업종별 추천표(`references/industry/*.csv`)는 Next Level Builder의
MIT 자료이며 고지는 [references/industry/LICENSE](./references/industry/LICENSE)에 있습니다.
글꼴과 아이콘 파일은 이 저장소에 없습니다. 각 제작사의 라이선스를 따릅니다.
